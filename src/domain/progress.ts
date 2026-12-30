/**
 * やり込み要素（#78〜#80）：デイリーミッション・ログインボーナス、星3評価、経験値とレベル。
 * どれも学習記録と一緒にブラウザ内に保存する。ここは計算だけを受け持つ。
 */
import { type BattleState, PLAYER_MAX_HP, battleStatus } from './battle.ts'

// ---- 経験値とレベル（#80） ----

/** 正解1問でもらえる経験値 */
export const XP_PER_CORRECT = 10
/** ステージで勝ったときの経験値 */
export const XP_PER_WIN = 30
/** その日のミッションを全部達成したときの経験値 */
export const XP_DAILY_COMPLETE = 50
/** その日初めて開いたときの経験値（ログインボーナス） */
export const XP_LOGIN = 20

export type LevelInfo = {
  level: number
  /** 今のレベルで貯めた経験値 */
  current: number
  /** 次のレベルまでに必要な経験値（今のレベルの分） */
  needed: number
  title: string
}

/** レベル n から n+1 に上がるのに必要な経験値 */
export function xpToNext(level: number): number {
  return 100 * level
}

const TITLES: [number, string][] = [
  [20, '大魔導士'],
  [10, '上級魔法使い'],
  [5, '魔法使い'],
  [1, '見習い魔法使い'],
]

export function levelInfo(xp: number): LevelInfo {
  let level = 1
  let rest = Math.max(0, Math.floor(xp))
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level)
    level += 1
  }
  const title = TITLES.find(([min]) => level >= min)?.[1] ?? TITLES.at(-1)![1]
  return { level, current: rest, needed: xpToNext(level), title }
}

/** 自分のHPの最大値。レベル5で+1、レベル10で+2（難しいステージの救済） */
export function playerMaxHp(level: number): number {
  return PLAYER_MAX_HP + (level >= 10 ? 2 : level >= 5 ? 1 : 0)
}

// ---- 星3評価（#79） ----

export type StarResult = {
  stars: number
  won: boolean
  /** ダメージ1回以下で勝った */
  fewMisses: boolean
  /** ノーダメージで勝った */
  noDamage: boolean
}

/**
 * バトルの結果から星を数える。勝てば1つ、ダメージ1回以下で+1、ノーダメージで+1。負けは0。
 * コンボ数を条件にすると、HPの少ないステージでは届く前に倒してしまうので使わない
 */
export function battleStars(state: BattleState): StarResult {
  const won = battleStatus(state) === 'won'
  // 守りで防いだ不正解はダメージに数えない（#84）
  const taken = state.playerMaxHp - state.playerHp
  const fewMisses = won && taken <= 1
  const noDamage = won && taken === 0
  return {
    stars: won ? 1 + Number(fewMisses) + Number(noDamage) : 0,
    won,
    fewMisses,
    noDamage,
  }
}

/** 星の表示（例：★★☆） */
export function starText(stars: number): string {
  return '★'.repeat(stars) + '☆'.repeat(3 - stars)
}

// ---- デイリーミッションとログインボーナス（#78） ----

export type Daily = {
  /** この記録の日付（YYYY-MM-DD、端末の時刻） */
  date: string
  correct: number
  wins: number
  maxCombo: number
  /** 全部達成のごほうびを受け取ったか */
  rewarded: boolean
}

export type Streak = {
  /** 最後に開いた日（YYYY-MM-DD） */
  last: string
  /** 連続で開いた日数 */
  days: number
}

export type Mission = {
  id: string
  label: string
  goal: number
  progress: number
}

export function emptyDaily(date: string): Daily {
  return { date, correct: 0, wins: 0, maxCombo: 0, rewarded: false }
}

/** 今日のミッション（毎日同じ3つ）と進み具合 */
export function missions(daily: Daily): Mission[] {
  return [
    { id: 'correct', label: '5問正解する', goal: 5, progress: daily.correct },
    { id: 'win', label: 'ステージで1回勝つ', goal: 1, progress: daily.wins },
    { id: 'combo', label: '3コンボを出す', goal: 3, progress: daily.maxCombo },
  ].map((m) => ({ ...m, progress: Math.min(m.progress, m.goal) }))
}

export function allMissionsDone(daily: Daily): boolean {
  return missions(daily).every((m) => m.progress >= m.goal)
}

/** 端末の時刻で今日の日付（YYYY-MM-DD） */
export function localDate(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** date の前の日（YYYY-MM-DD） */
export function previousDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return localDate(new Date(y, m - 1, d - 1))
}
