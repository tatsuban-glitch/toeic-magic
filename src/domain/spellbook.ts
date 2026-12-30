import { BLANK, type Question } from '../data/schema.ts'
import type { RecordedAnswer } from '../storage/record.ts'

/**
 * 魔法書（#57）：一度でも正解した問題を「覚えた呪文」として集める。
 * 問題データから消えた問題は数えない。並びは問題IDの順。
 */
export function learnedQuestions(
  questions: readonly Question[],
  answers: readonly RecordedAnswer[],
): Question[] {
  const learned = new Set(
    answers.filter((a) => a.correct).map((a) => a.questionId),
  )
  return questions
    .filter((q) => learned.has(q.id))
    .sort((a, b) => a.id.localeCompare(b.id))
}

/** 文法問題の空所に正解を入れた文。[前, 正解, 後] に分けて返す */
export function filledSentence(
  prompt: string,
  answer: string,
): [string, string, string] {
  const i = prompt.indexOf(BLANK)
  if (i < 0) return [prompt, '', '']
  return [prompt.slice(0, i), answer, prompt.slice(i + BLANK.length)]
}
