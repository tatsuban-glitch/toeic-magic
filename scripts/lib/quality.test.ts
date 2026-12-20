import { describe, expect, it } from 'vitest'
import {
  makeGrammar,
  makeWord,
  seededRandom,
} from '../../src/test/factories.ts'
import {
  buildCrossCheckPrompt,
  buildReviewChecklist,
  compareAnswers,
  mergeQuestions,
  parseAnswers,
  pickSample,
} from './quality.ts'

const unchecked = (q: ReturnType<typeof makeWord>) => ({
  ...q,
  quality: { ...q.quality, crossChecked: false },
})

describe('buildCrossCheckPrompt', () => {
  it('問題と選択肢を記号付きで並べ、正解は含めない', () => {
    const prompt = buildCrossCheckPrompt([makeWord(1), makeGrammar(2)])
    expect(prompt).toContain('1. 「word1」の意味として')
    expect(prompt).toContain('(A) 正解1')
    expect(prompt).toContain('2. 空所に入る')
    expect(prompt).toContain('Sentence 2 _____ here.')
    expect(prompt).not.toMatch(/answer|正解は/)
  })
})

describe('parseAnswers', () => {
  it('「1: B」の形を読み取る', () => {
    expect(parseAnswers('1: B\n2: A')).toEqual(
      new Map([
        [1, 1],
        [2, 0],
      ]),
    )
  })

  it('書き方の揺れ（全角、小文字、括弧、ピリオド）を許す', () => {
    const text = '１：Ｃ\n2. d\n3 (A)\n 4) b \n説明の行は無視する'
    expect(parseAnswers(text)).toEqual(
      new Map([
        [1, 2],
        [2, 3],
        [3, 0],
        [4, 1],
      ]),
    )
  })
})

describe('compareAnswers', () => {
  it('一致した問題は crossChecked を true にし、それ以外は除外する', () => {
    const questions = [
      unchecked(makeWord(1)),
      unchecked(makeWord(2)),
      unchecked(makeWord(3)),
    ]
    // 単語の正解は A（0）。2問目は B と答え、3問目は回答なし
    const result = compareAnswers(questions, parseAnswers('1: A\n2: B'))
    expect(result.passed.map((q) => q.id)).toEqual(['w-0001'])
    expect(result.passed[0].quality.crossChecked).toBe(true)
    expect(result.rejected).toEqual([
      { question: questions[1], otherAnswer: 1 },
      { question: questions[2], otherAnswer: null },
    ])
  })
})

describe('pickSample', () => {
  it('1割（切り上げ）を重複なしで選ぶ', () => {
    const items = Array.from({ length: 25 }, (_, i) => i)
    const sample = pickSample(items, seededRandom(1))
    expect(sample).toHaveLength(3)
    expect(new Set(sample).size).toBe(3)
  })

  it('少なくとも1問は選ぶ。候補がなければ空', () => {
    expect(pickSample([1, 2, 3], seededRandom(1))).toHaveLength(1)
    expect(pickSample([], seededRandom(1))).toEqual([])
  })
})

describe('buildReviewChecklist', () => {
  it('問題ID・正解・解説をチェックボックス付きで並べる', () => {
    const text = buildReviewChecklist([makeWord(1)], 10)
    expect(text).toContain('1問 / 採用候補10問')
    expect(text).toContain('- [ ] `w-0001` word1 → **正解1**')
    expect(text).toContain('誤りの数')
  })
})

describe('mergeQuestions', () => {
  it('新しい問題を加え、抜き取りで確認した問題は humanReviewed を true にする', () => {
    const merged = mergeQuestions(
      [makeWord(1)],
      [makeWord(2), makeWord(3)],
      new Set(['w-0003']),
    )
    expect(merged.map((q) => q.id)).toEqual(['w-0001', 'w-0002', 'w-0003'])
    expect(merged[1].quality.humanReviewed).toBe(false)
    expect(merged[2].quality.humanReviewed).toBe(true)
  })

  it('IDが採用済みと重複していたら失敗する', () => {
    expect(() =>
      mergeQuestions([makeWord(1)], [makeWord(1)], new Set()),
    ).toThrow('重複')
  })

  it('クロスチェックを通っていない問題は採用できない', () => {
    expect(() =>
      mergeQuestions([], [unchecked(makeWord(1))], new Set()),
    ).toThrow('クロスチェック')
  })
})
