import type { Question } from '../data/schema.ts'

/**
 * 復習モード（R-04）で出題する問題：間違えた問題の一覧にあり、今の問題データにも残っているもの。
 * 問題データから消えたIDは数えない。
 */
export function reviewPool(
  questions: readonly Question[],
  wrongIds: readonly string[],
): Question[] {
  const wrong = new Set(wrongIds)
  return questions.filter((q) => wrong.has(q.id))
}
