import { describe, expect, it } from 'vitest'
import { STAGES } from '../../domain/stages.ts'
import { makeWord } from '../../test/factories.ts'
import { allQuestions, questionsForLevels } from './index.ts'

describe('出題する問題', () => {
  it('指定した難易度の問題だけに絞る', () => {
    const easy = { ...makeWord(1), level: 500 }
    const mid = { ...makeWord(2), level: 700 }
    const hard = { ...makeWord(3), level: 800 }
    expect(
      questionsForLevels([easy, mid, hard], [500]).map((q) => q.id),
    ).toEqual(['w-0001'])
    expect(
      questionsForLevels([easy, mid, hard], [700, 800]).map((q) => q.id),
    ).toEqual(['w-0002', 'w-0003'])
  })

  it('採用済みの問題は、すべてクロスチェックを通っている', () => {
    expect(allQuestions.filter((q) => !q.quality.crossChecked)).toEqual([])
  })

  it('500点レベルは、単語100問以上・文法50問以上ある', () => {
    const pool = questionsForLevels(allQuestions, [500])
    expect(pool.filter((q) => q.type === 'word').length).toBeGreaterThanOrEqual(
      100,
    )
    expect(
      pool.filter((q) => q.type === 'grammar').length,
    ).toBeGreaterThanOrEqual(50)
  })

  it.each([600, 700, 800])(
    '%i点レベルには、単語80問以上・文法40問以上ある',
    (level) => {
      const pool = questionsForLevels(allQuestions, [level])
      expect(
        pool.filter((q) => q.type === 'word').length,
      ).toBeGreaterThanOrEqual(80)
      expect(
        pool.filter((q) => q.type === 'grammar').length,
      ).toBeGreaterThanOrEqual(40)
    },
  )

  it('どの問題も、いずれかのステージの難易度になっている', () => {
    const levels = new Set(STAGES.flatMap((s) => s.levels))
    expect(allQuestions.filter((q) => !levels.has(q.level))).toEqual([])
  })
})
