import { describe, expect, it } from 'vitest'
import { makeGrammar, makeWord } from '../test/factories.ts'
import { filledSentence, learnedQuestions } from './spellbook.ts'

const at = '2026-12-30T00:00:00Z'

describe('learnedQuestions', () => {
  const questions = [makeWord(2), makeWord(1), makeGrammar(1)]

  it('一度でも正解した問題だけを、IDの順に返す', () => {
    const answers = [
      { questionId: 'w-0002', correct: false, at },
      { questionId: 'w-0002', correct: true, at },
      { questionId: 'w-0001', correct: true, at },
      { questionId: 'g-0001', correct: false, at },
    ]
    expect(learnedQuestions(questions, answers).map((q) => q.id)).toEqual([
      'w-0001',
      'w-0002',
    ])
  })

  it('問題データにない問題は数えない', () => {
    const answers = [{ questionId: 'w-9999', correct: true, at }]
    expect(learnedQuestions(questions, answers)).toEqual([])
  })
})

describe('filledSentence', () => {
  it('空所に正解を入れた文を、前・正解・後に分ける', () => {
    expect(filledSentence('Submit it _____ Friday.', 'by')).toEqual([
      'Submit it ',
      'by',
      ' Friday.',
    ])
  })
})
