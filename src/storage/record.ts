/**
 * 学習記録（R-05）。ブラウザのlocalStorageだけに保存し、外部には送らない。
 * 形式は docs/03-design.md の「学習記録データ」のとおり。
 */
import { z } from 'zod'
import {
  XP_DAILY_COMPLETE,
  XP_LOGIN,
  XP_PER_CORRECT,
  XP_PER_WIN,
  allMissionsDone,
  emptyDaily,
  levelInfo,
  previousDate,
} from '../domain/progress.ts'
import {
  DUPLICATE_REFUND,
  GACHA_COST,
  type Item,
  STARTING_STONES,
  STONES_DAILY,
  STONES_LEVEL_UP,
  STONES_LOGIN,
  STONES_PER_STAR,
  boost,
  itemById,
  rollGacha,
  totalEffect,
} from '../domain/gear.ts'
import type { Random } from '../domain/quiz.ts'
import { MASTERED, type Reviews, updateReview } from '../domain/srs.ts'

export const STORAGE_KEY = 'toeic-magic:v1'
/** 保存する回答の上限。超えたら古いものから消す（localStorageの容量対策） */
export const MAX_ANSWERS = 5000

const RecordedAnswerSchema = z.object({
  questionId: z.string(),
  correct: z.boolean(),
  at: z.string(),
})

const RecordFieldsSchema = z.object({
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
  // ここから下は #84 で追加
  /** 魔石（ガチャに使う。課金はない） */
  stones: z.number().int().min(0).default(STARTING_STONES),
  /** 持っている装備・ペットのID */
  items: z.array(z.string()).default([]),
  /** 身につけている装備・ペット（枠ごとにID） */
  equipped: z
    .object({
      staff: z.string().optional(),
      robe: z.string().optional(),
      charm: z.string().optional(),
      pet: z.string().optional(),
    })
    .default({}),
  // ここから下は #87 で追加
  /** 間違えた問題の復習の記録（忘却曲線）。キーは問題のID */
  reviews: z
    .record(
      z.string(),
      z.object({
        box: z.number().int().min(0),
        due: z.string(),
        misses: z.number().int().min(0),
      }),
    )
    .default({}),
})

/**
 * 古い記録の「間違えた問題の一覧」（wrongIds）は、すぐ復習できる段階0として reviews に移す（#87）。
 * wrongIds は形式を変えないために残すが、使わない（いつも空）
 */
const LearningRecordSchema = RecordFieldsSchema.transform((record) => {
  if (record.wrongIds.length === 0) return record
  const reviews: Reviews = { ...record.reviews }
  for (const id of record.wrongIds) {
    reviews[id] ??= { box: 0, due: '', misses: 1 }
  }
  return { ...record, reviews, wrongIds: [] }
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
    stones: STARTING_STONES,
    items: [],
    equipped: {},
    reviews: {},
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
 * 間違えた問題には印を付け、忘却曲線にそって次の復習日を決める（#87、src/domain/srs.ts）
 */
export function addAnswer(
  record: LearningRecord,
  answer: RecordedAnswer,
  today: string = answer.at.slice(0, 10),
): LearningRecord {
  const answers = [...record.answers, answer].slice(-MAX_ANSWERS)
  return {
    ...record,
    answers,
    reviews: updateReview(
      record.reviews,
      answer.questionId,
      answer.correct,
      today,
    ),
  }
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
  /** 復習中（習得していない）の問題の数 */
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
    wrongCount: Object.values(record.reviews).filter((r) => r.box < MASTERED)
      .length,
  }
}

// ---- やり込み要素（#78〜#80） ----

/** 経験値を足す。レベルが上がった分だけ魔石も渡す（#84） */
function gainXp(record: LearningRecord, amount: number): LearningRecord {
  const before = levelInfo(record.xp).level
  const xp = record.xp + amount
  const ups = levelInfo(xp).level - before
  return { ...record, xp, stones: record.stones + ups * STONES_LEVEL_UP }
}

/** バトルでもらう経験値。装備・ペットで増える */
function battleXp(record: LearningRecord, amount: number): number {
  return boost(amount, totalEffect(record.equipped).xpRate)
}

function dailyOf(record: LearningRecord, today: string) {
  return record.daily.date === today ? record.daily : emptyDaily(today)
}

/** ミッションを全部達成していて、まだごほうびを受け取っていなければ渡す */
function rewardDaily(record: LearningRecord): LearningRecord {
  if (record.daily.rewarded || !allMissionsDone(record.daily)) return record
  return gainXp(
    {
      ...record,
      stones: record.stones + STONES_DAILY,
      daily: { ...record.daily, rewarded: true },
    },
    XP_DAILY_COMPLETE,
  )
}

export type LoginResult = {
  record: LearningRecord
  /** その日初めて開いたときだけ：連続日数ともらった経験値・魔石 */
  bonus?: { days: number; xp: number; stones: number }
}

/** アプリを開いたときに呼ぶ。その日初めてならログインボーナスを渡し、連続日数を数える */
export function login(record: LearningRecord, today: string): LoginResult {
  if (record.streak.last === today) return { record }
  const days =
    record.streak.last === previousDate(today) ? record.streak.days + 1 : 1
  return {
    record: gainXp(
      {
        ...record,
        stones: record.stones + STONES_LOGIN,
        streak: { last: today, days },
        daily: dailyOf(record, today),
      },
      XP_LOGIN,
    ),
    bonus: { days, xp: XP_LOGIN, stones: STONES_LOGIN },
  }
}

/** 1問答えたときの経験値とミッションの進み具合。復習モードでも数える */
export function addProgress(
  record: LearningRecord,
  today: string,
  { correct, combo }: { correct: boolean; combo: number },
): LearningRecord {
  const daily = dailyOf(record, today)
  const gained = gainXp(record, correct ? battleXp(record, XP_PER_CORRECT) : 0)
  return rewardDaily({
    ...gained,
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
  const gained = gainXp(record, battleXp(record, XP_PER_WIN))
  const stones = boost(
    STONES_PER_STAR * stars,
    totalEffect(record.equipped).stoneRate,
  )
  return rewardDaily({
    ...gained,
    stones: gained.stones + stones,
    stars: { ...record.stars, [key]: Math.max(record.stars[key] ?? 0, stars) },
    daily: { ...daily, wins: daily.wins + 1 },
  })
}

// ---- ガチャと装備・ペット（#84） ----

export type GachaResult = {
  record: LearningRecord
  item: Item
  /** もう持っていた（魔石に戻した） */
  duplicate: boolean
  /** かぶりで戻った魔石 */
  refund: number
}

/** ガチャを1回引く。魔石が足りなければ undefined */
export function pullGacha(
  record: LearningRecord,
  random: Random = Math.random,
): GachaResult | undefined {
  if (record.stones < GACHA_COST) return undefined
  const item = rollGacha(random)
  const duplicate = record.items.includes(item.id)
  const refund = duplicate ? DUPLICATE_REFUND[item.rarity] : 0
  return {
    record: {
      ...record,
      stones: record.stones - GACHA_COST + refund,
      items: duplicate ? record.items : [...record.items, item.id],
    },
    item,
    duplicate,
    refund,
  }
}

/** 持っている装備・ペットを身につける。同じ枠のものは外れる。もう身につけていれば外す */
export function toggleEquip(
  record: LearningRecord,
  itemId: string,
): LearningRecord {
  const item = itemById(itemId)
  if (!item || !record.items.includes(itemId)) return record
  const equipped = { ...record.equipped }
  if (equipped[item.slot] === itemId) delete equipped[item.slot]
  else equipped[item.slot] = itemId
  return { ...record, equipped }
}
