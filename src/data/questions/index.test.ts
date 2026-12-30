import { describe, expect, it } from 'vitest'
import { makeWord } from '../../test/factories.ts'
import {
  TARGET_LEVEL,
  allQuestions,
  playableQuestions,
  questionsForLevel,
} from './index.ts'

describe('出題する問題', () => {
  it('500点レベル以外の問題は出題しない', () => {
    const easy = { ...makeWord(1), level: 500 }
    const hard = { ...makeWord(2), level: 800 }
    expect(questionsForLevel([easy, hard]).map((q) => q.id)).toEqual(['w-0001'])
  })

  it('アプリで出題する問題は、すべて目標の難易度になっている', () => {
    expect(playableQuestions.every((q) => q.level === TARGET_LEVEL)).toBe(true)
  })

  it('採用済みの問題は、すべてクロスチェックを通っている', () => {
    expect(allQuestions.filter((q) => !q.quality.crossChecked)).toEqual([])
  })

  it('単語は100問以上、文法は50問以上ある', () => {
    const count = (type: string) =>
      playableQuestions.filter((q) => q.type === type).length
    expect(count('word')).toBeGreaterThanOrEqual(100)
    expect(count('grammar')).toBeGreaterThanOrEqual(50)
  })
})
