/**
 * 学習記録（R-05）。ブラウザのlocalStorageだけに保存し、外部には送らない。
 * 形式は docs/03-design.md の「学習記録データ」のとおり。
 */
import { z } from 'zod'
import type { BattleMode } from '../domain/battle.ts'
import {
  XP_DAILY_COMPLETE,
  XP_LOGIN,
  XP_PER_CORRECT,
  XP_PER_WIN,
  allMissionsDone,
  emptyDaily,
  previousDate,
} from '../domain/progress.ts'

export const STORAGE_KEY = 'toeic-magic:v1'
/** 保存する回答の上限。超えたら古いものから消す（localStorageの容量対策） */
export const MAX_ANSWERS = 5000

const RecordedAnswerSchema = z.object({
  questionId: z.string(),
  correct: z.boolean(),
  at: z.string(),
})

const LearningRecordSchema = z.object({
  version: z.literal(1),
  answers: z.array(RecordedAnswerSchema),
  wrongIds: z.array(z.string()),
  /** 倒した一番奥のステージ（#56で追加。古い記録にはないので0とみなす） */
  clearedStage: z.number().int().min(0).default(0),
  // ここから下は #78〜#80 で追加。古い記録にはないので、既定の値で読む
  /** 経験値の合計 */
  xp: z.number().int().min(0).default(0),
  /** ステージごとの最高の星の数（キーはステージ番号） */
  stars: z.record(z.string(), z.number().int().min(0).max(3)).default({}),
  /** 今日のミッションの進み具合 */
  daily: z
    .object({
      date: z.string(),
      correct: z.number().int().min(0),
      wins: z.number().int().min(0),
      maxCombo: z.number().int().min(0),
      rewarded: z.boolean(),
    })
    .default(emptyDaily('')),
  /** ログインの連続日数 */
  streak: z
    .object({ last: z.string(), days: z.number().int().min(0) })
    .default({ last: '', days: 0 }),
})

export type RecordedAnswer = z.infer<typeof RecordedAnswerSchema>
export type LearningRecord = z.output<typeof LearningRecordSchema>

export function emptyRecord(): LearningRecord {
  return {
    version: 1,
    answers: [],
    wrongIds: [],
    clearedStage: 0,
    xp: 0,
    stars: {},
    daily: emptyDaily(''),
    streak: { last: '', days: 0 },
  }
}

/** JSONの値を記録として読む。形式が違えば null（復活の呪文の読み込みに使う） */
export function toRecord(value: unknown): LearningRecord | null {
  const result = LearningRecordSchema.safeParse(value)
  return result.success ? result.data : null
}

/** 保存された文字列を記録に戻す。ない・壊れている・形式が違うときは空の記録にする */
export function parseRecord(raw: string | null): LearningRecord {
  if (raw === null) return emptyRecord()
  try {
    const result = LearningRecordSchema.safeParse(JSON.parse(raw))
    return result.success ? result.data : emptyRecord()
  } catch {
    return emptyRecord()
  }
}

/** 記録を読む。localStorageが使えない環境でも止まらない */
export function loadRecord(storage: Storage = localStorage): LearningRecord {
  try {
    return parseRecord(storage.getItem(STORAGE_KEY))
  } catch {
    return emptyRecord()
  }
}

/** 記録を保存する。保存できなくても（容量超過、使用禁止の設定など）アプリは止めない */
export function saveRecord(
  record: LearningRecord,
  storage: Storage = localStorage,
): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(record))
    return true
  } catch {
    return false
  }
}

export function clearRecord(storage: Storage = localStorage): void {
  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    // 消せない環境では何もしない
  }
}

/**
 * 回答を1件足した、新しい記録を返す。
 * - 間違えた問題は「間違えた問題」の一覧に入れる（重複はさせない）
 * - 復習モードで正解した問題は一覧から外す（要件の決定事項3）
 */
export function addAnswer(
  record: LearningRecord,
  answer: RecordedAnswer,
  mode: BattleMode,
): LearningRecord {
  const answers = [...record.answers, answer].slice(-MAX_ANSWERS)
  let wrongIds = record.wrongIds
  if (!answer.correct && !wrongIds.includes(answer.questionId)) {
    wrongIds = [...wrongIds, answer.questionId]
  } else if (answer.correct && mode === 'review') {
    wrongIds = wrongIds.filter((id) => id !== answer.questionId)
  }
  return { ...record, answers, wrongIds }
}

/** ステージを倒したことを記録する。前に倒したステージより手前なら変えない */
export function clearStage(
  record: LearningRecord,
  stageId: number,
): LearningRecord {
  return { ...record, clearedStage: Math.max(record.clearedStage, stageId) }
}

export type TypeStats = {
  answered: number
  correct: number
  /** 正答率（0〜1）。回答が0件なら0 */
  accuracy: number
}

export type RecordSummary = {
  word: TypeStats
  grammar: TypeStats
  wrongCount: number
}

function stats(answers: readonly RecordedAnswer[]): TypeStats {
  const correct = answers.filter((a) => a.correct).length
  return {
    answered: answers.length,
    correct,
    accuracy: answers.length === 0 ? 0 : correct / answers.length,
  }
}

/** 単語・文法別の回答数と正答率、間違えた問題の件数を集計する。種類はIDの頭文字（w-／g-）で見分ける */
export function summarizeRecord(record: LearningRecord): RecordSummary {
  return {
    word: stats(record.answers.filter((a) => a.questionId.startsWith('w-'))),
    grammar: stats(record.answers.filter((a) => a.questionId.startsWith('g-'))),
    wrongCount: record.wrongIds.length,
  }
}

// ---- やり込み要素（#78〜#80） ----

function dailyOf(record: LearningRecord, today: string) {
  return record.daily.date === today ? record.daily : emptyDaily(today)
}

/** ミッションを全部達成していて、まだごほうびを受け取っていなければ渡す */
function rewardDaily(record: LearningRecord): LearningRecord {
  if (record.daily.rewarded || !allMissionsDone(record.daily)) return record
  return {
    ...record,
    xp: record.xp + XP_DAILY_COMPLETE,
    daily: { ...record.daily, rewarded: true },
  }
}

export type LoginResult = {
  record: LearningRecord
  /** その日初めて開いたときだけ：連続日数ともらった経験値 */
  bonus?: { days: number; xp: number }
}

/** アプリを開いたときに呼ぶ。その日初めてならログインボーナスを渡し、連続日数を数える */
export function login(record: LearningRecord, today: string): LoginResult {
  if (record.streak.last === today) return { record }
  const days =
    record.streak.last === previousDate(today) ? record.streak.days + 1 : 1
  return {
    record: {
      ...record,
      xp: record.xp + XP_LOGIN,
      streak: { last: today, days },
      daily: dailyOf(record, today),
    },
    bonus: { days, xp: XP_LOGIN },
  }
}

/** 1問答えたときの経験値とミッションの進み具合。復習モードでも数える */
export function addProgress(
  record: LearningRecord,
  today: string,
  { correct, combo }: { correct: boolean; combo: number },
): LearningRecord {
  const daily = dailyOf(record, today)
  return rewardDaily({
    ...record,
    xp: record.xp + (correct ? XP_PER_CORRECT : 0),
    daily: {
      ...daily,
      correct: daily.correct + (correct ? 1 : 0),
      maxCombo: Math.max(daily.maxCombo, combo),
    },
  })
}

/** ステージで勝ったときの経験値・ミッション・星（最高記録を残す） */
export function addStageWin(
  record: LearningRecord,
  today: string,
  stageId: number,
  stars: number,
): LearningRecord {
  const daily = dailyOf(record, today)
  const key = String(stageId)
  return rewardDaily({
    ...record,
    xp: record.xp + XP_PER_WIN,
    stars: { ...record.stars, [key]: Math.max(record.stars[key] ?? 0, stars) },
    daily: { ...daily, wins: daily.wins + 1 },
  })
}
