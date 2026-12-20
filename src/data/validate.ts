import { z } from 'zod'
import { type Question, QuestionSchema } from './schema.ts'

export type ValidationResult =
  { ok: true; questions: Question[] } | { ok: false; errors: string[] }

/**
 * 問題データ（1ファイル分）を検証する。
 * 形式（スキーマ）に加えて、ファイル内でIDと問題文が重複していないかを確かめる。
 */
export function validateQuestions(data: unknown): ValidationResult {
  const parsed = z.array(QuestionSchema).safeParse(data)
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => {
        const where = issue.path
          .map((p) => (typeof p === 'number' ? `[${p}]` : `.${String(p)}`))
          .join('')
        return `${where || '(全体)'}: ${issue.message}`
      }),
    }
  }

  const questions = parsed.data
  const errors = [
    ...findDuplicates(questions, (q) => q.id, 'ID'),
    ...findDuplicates(
      questions,
      (q) => q.prompt.trim().toLowerCase(),
      '問題文',
    ),
  ]
  return errors.length === 0 ? { ok: true, questions } : { ok: false, errors }
}

function findDuplicates(
  questions: Question[],
  keyOf: (q: Question) => string,
  label: string,
): string[] {
  const firstIndex = new Map<string, number>()
  const errors: string[] = []
  questions.forEach((q, i) => {
    const key = keyOf(q)
    const first = firstIndex.get(key)
    if (first === undefined) {
      firstIndex.set(key, i)
    } else {
      errors.push(`[${i}]: ${label}が [${first}] と重複している（${key}）`)
    }
  })
  return errors
}
