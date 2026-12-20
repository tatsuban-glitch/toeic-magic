import { z } from 'zod'

/** 空所の記号。文法問題の問題文に必ず含める */
export const BLANK = '_____'

const nonEmpty = z.string().trim().min(1)

const choices = z
  .array(nonEmpty)
  .length(4, '選択肢はちょうど4つにする')
  .refine((list) => new Set(list).size === list.length, '選択肢が重複している')

const quality = z.strictObject({
  /** 問題を生成したAI */
  generatedBy: nonEmpty,
  /** 別のAIによるクロスチェックで正解が一致したか */
  crossChecked: z.boolean(),
  /** PMが抜き取りで確認したか */
  humanReviewed: z.boolean(),
})

const common = {
  /** 想定する目標スコア（例：500） */
  level: z.number().int().positive(),
  choices,
  /** choices の何番目（0〜3）が正解か */
  answer: z.number().int().min(0).max(3),
  quality,
}

export const WordQuestionSchema = z.strictObject({
  id: z.string().regex(/^w-\d{4}$/, 'IDは w-0001 の形にする'),
  type: z.literal('word'),
  /** 英単語 */
  prompt: nonEmpty,
  ...common,
  explanation: z.strictObject({
    partOfSpeech: nonEmpty,
    example: z.strictObject({ en: nonEmpty, ja: nonEmpty }),
  }),
})

export const GrammarQuestionSchema = z.strictObject({
  id: z.string().regex(/^g-\d{4}$/, 'IDは g-0001 の形にする'),
  type: z.literal('grammar'),
  /** 空所を含む英文 */
  prompt: nonEmpty.refine(
    (text) => text.includes(BLANK),
    `問題文に空所（${BLANK}）を入れる`,
  ),
  ...common,
  explanation: z.strictObject({
    point: nonEmpty,
    translation: nonEmpty,
  }),
})

export const QuestionSchema = z.discriminatedUnion('type', [
  WordQuestionSchema,
  GrammarQuestionSchema,
])

export type WordQuestion = z.infer<typeof WordQuestionSchema>
export type GrammarQuestion = z.infer<typeof GrammarQuestionSchema>
export type Question = z.infer<typeof QuestionSchema>
