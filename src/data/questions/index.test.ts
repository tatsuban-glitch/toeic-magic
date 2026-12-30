import { describe, expect, it } from 'vitest'
import { STAGES } from '../../domain/stages.ts'
import { makeWord } from '../../test/factories.ts'
import { allQuestions, questionsForLevel } from './index.ts'

describe('出題する問題', () => {
  it('指定した難易度の問題だけに絞る', () => {
    const easy = { ...makeWord(1), level: 500 }
    const hard = { ...makeWord(2), level: 800 }
    expect(questionsForLevel([easy, hard], 500).map((q) => q.id)).toEqual([
      'w-0001',
    ])
  })

  it('採用済みの問題は、すべてクロスチェックを通っている', () => {
    expect(allQuestions.filter((q) => !q.quality.crossChecked)).toEqual([])
  })

  it('500点レベルは、単語100問以上・文法50問以上ある', () => {
    const pool = questionsForLevel(allQuestions, 500)
    expect(pool.filter((q) => q.type === 'word').length).toBeGreaterThanOrEqual(
      100,
    )
    expect(
      pool.filter((q) => q.type === 'grammar').length,
    ).toBeGreaterThanOrEqual(50)
  })

  it.each(STAGES.map((s) => [s.id, s.level]))(
    'ステージ%iの難易度（%i点）には、単語40問以上・文法20問以上ある',
    (_id, level) => {
      const pool = questionsForLevel(allQuestions, level)
      expect(
        pool.filter((q) => q.type === 'word').length,
      ).toBeGreaterThanOrEqual(40)
      expect(
        pool.filter((q) => q.type === 'grammar').length,
      ).toBeGreaterThanOrEqual(20)
    },
  )

  it('どの問題も、いずれかのステージの難易度になっている', () => {
    const levels = new Set(STAGES.map((s) => s.level))
    expect(allQuestions.filter((q) => !levels.has(q.level))).toEqual([])
  })
})
