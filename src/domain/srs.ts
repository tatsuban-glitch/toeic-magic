/**
 * 忘却曲線にそった復習（#87）。間違えた問題に印を付け、
 * 正解するたびに次の復習までの間隔を 1日 → 3日 → 7日 → 14日 → 30日 とのばす。
 * 30日後の復習でも正解したら「習得」。どの段階でも間違えたら最初に戻る。
 */
import { localDate } from './progress.ts'

/** 段階ごとに、次の復習までの日数（段階1〜5） */
export const INTERVALS = [1, 3, 7, 14, 30] as const
/** 習得した段階 */
export const MASTERED = INTERVALS.length + 1

export type ReviewItem = {
  /** 0：間違えたばかり（その日のうちに復習できる）／1〜5：復習の段階／6：習得 */
  box: number
  /** 次の復習日（YYYY-MM-DD）。'' はすぐ */
  due: string
  /** 間違えた回数 */
  misses: number
}

export type Reviews = Record<string, ReviewItem>

/** 日付に日数を足す */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return localDate(new Date(y, m - 1, d + days))
}

/**
 * 1問答えたあとの復習の記録。
 * - 間違えた：段階0・今日が復習日（印が付く）
 * - 復習日が来ている問題に正解：段階を1つ上げ、次の復習日をのばす
 * - 復習日より前に正解（通常のバトルでたまたま出た）：変えない（間隔を空けることに意味がある）
 */
export function updateReview(
  reviews: Reviews,
  questionId: string,
  correct: boolean,
  today: string,
): Reviews {
  const item = reviews[questionId]
  if (!correct) {
    return {
      ...reviews,
      [questionId]: { box: 0, due: today, misses: (item?.misses ?? 0) + 1 },
    }
  }
  if (!item || item.box >= MASTERED || item.due > today) return reviews
  const box = item.box + 1
  return {
    ...reviews,
    [questionId]: {
      ...item,
      box,
      due: box >= MASTERED ? '' : addDays(today, INTERVALS[box - 1]),
    },
  }
}

/** 今日復習する問題（習得したものは除く） */
export function dueIds(reviews: Reviews, today: string): string[] {
  return Object.entries(reviews)
    .filter(([, r]) => r.box < MASTERED && r.due <= today)
    .map(([id]) => id)
}

/** 次の復習日（今日より後で一番近い日）と、その日の数。なければ undefined */
export function nextDue(
  reviews: Reviews,
  today: string,
): { date: string; count: number } | undefined {
  const future = Object.values(reviews)
    .filter((r) => r.box < MASTERED && r.due > today)
    .map((r) => r.due)
    .sort()
  if (future.length === 0) return undefined
  const date = future[0]
  return { date, count: future.filter((d) => d === date).length }
}

/** 段階ごとの数（0〜6） */
export function boxCounts(reviews: Reviews): number[] {
  const counts = Array.from({ length: MASTERED + 1 }, () => 0)
  for (const r of Object.values(reviews)) counts[Math.min(r.box, MASTERED)]++
  return counts
}

/** 段階の名前 */
export function boxLabel(box: number): string {
  if (box <= 0) return '間違えたばかり'
  if (box >= MASTERED) return '習得'
  return `${INTERVALS[box - 1]}日後に復習`
}

/** 「1/5」のような短い日付 */
export function shortDate(date: string): string {
  const [, m, d] = date.split('-').map(Number)
  return `${m}/${d}`
}
