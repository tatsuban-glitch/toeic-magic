import { describe, expect, it } from 'vitest'
import grammarQuestions from './questions/grammar.json'
import wordQuestions from './questions/word.json'
import { validateQuestions } from './validate.ts'

const word = () => ({
  id: 'w-0001',
  type: 'word',
  level: 500,
  prompt: 'postpone',
  choices: ['延期する', '提案する', '準備する', '取り消す'],
  answer: 0,
  explanation: {
    partOfSpeech: '動詞',
    example: { en: 'The meeting was postponed.', ja: '会議は延期された。' },
  },
  quality: { generatedBy: 'claude', crossChecked: false, humanReviewed: false },
})

const grammar = () => ({
  id: 'g-0001',
  type: 'grammar',
  level: 500,
  prompt: 'The report must be submitted _____ Friday.',
  choices: ['by', 'until', 'since', 'during'],
  answer: 0,
  explanation: { point: '期限は by', translation: '金曜日までに提出する。' },
  quality: { generatedBy: 'claude', crossChecked: false, humanReviewed: false },
})

function errorsOf(data: unknown): string[] {
  const result = validateQuestions(data)
  return result.ok ? [] : result.errors
}

describe('validateQuestions', () => {
  it('正しい単語問題と文法問題を受け入れる', () => {
    const result = validateQuestions([word(), grammar()])
    expect(result.ok).toBe(true)
  })

  it('選択肢が4つでないと失敗する', () => {
    const q = { ...word(), choices: ['延期する', '提案する', '準備する'] }
    expect(errorsOf([q])).toEqual([expect.stringContaining('[0].choices')])
  })

  it('選択肢が重複していると失敗する', () => {
    const q = {
      ...word(),
      choices: ['延期する', '延期する', '準備する', '取り消す'],
    }
    expect(errorsOf([q])).toEqual([expect.stringContaining('選択肢が重複')])
  })

  it('正解の番号が0〜3の外だと失敗する', () => {
    expect(errorsOf([{ ...word(), answer: 4 }])).toEqual([
      expect.stringContaining('[0].answer'),
    ])
    expect(errorsOf([{ ...word(), answer: -1 }])).toHaveLength(1)
  })

  it('必須項目が欠けていると失敗する', () => {
    const { explanation: _, ...q } = word()
    expect(errorsOf([q])).toEqual([expect.stringContaining('[0].explanation')])
  })

  it('知らない項目があると失敗する（項目名の書き間違いを防ぐ）', () => {
    expect(errorsOf([{ ...word(), answr: 0 }])).toHaveLength(1)
  })

  it('文法問題の問題文に空所がないと失敗する', () => {
    const q = {
      ...grammar(),
      prompt: 'The report must be submitted by Friday.',
    }
    expect(errorsOf([q])).toEqual([expect.stringContaining('空所')])
  })

  it('IDが重複していると失敗する', () => {
    const second = { ...word(), prompt: 'invoice' }
    expect(errorsOf([word(), second])).toEqual([
      expect.stringContaining('IDが [0] と重複'),
    ])
  })

  it('問題文が重複していると失敗する（大文字・小文字は区別しない）', () => {
    const second = { ...word(), id: 'w-0002', prompt: 'Postpone' }
    expect(errorsOf([word(), second])).toEqual([
      expect.stringContaining('問題文が [0] と重複'),
    ])
  })

  it('配列でないデータは失敗する', () => {
    expect(errorsOf({})).toHaveLength(1)
  })

  it('リポジトリの問題データはすべて検証を通る', () => {
    expect(errorsOf(wordQuestions)).toEqual([])
    expect(errorsOf(grammarQuestions)).toEqual([])
  })
})
