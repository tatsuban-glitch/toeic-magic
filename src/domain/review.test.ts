import { describe, expect, it } from 'vitest'
import { makeGrammar, makeWord } from '../test/factories.ts'
import { reviewPool } from './review.ts'

describe('reviewPool', () => {
  const questions = [makeWord(1), makeWord(2), makeGrammar(1)]

  it('間違えた問題だけを返す', () => {
    expect(
      reviewPool(questions, ['w-0002', 'g-0001']).map((q) => q.id),
    ).toEqual(['w-0002', 'g-0001'])
  })

  it('問題データにないIDは数えない', () => {
    expect(reviewPool(questions, ['w-9999'])).toEqual([])
  })

  it('間違えた問題がなければ空', () => {
    expect(reviewPool(questions, [])).toEqual([])
  })
})
