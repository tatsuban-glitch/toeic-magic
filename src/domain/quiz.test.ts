import { describe, expect, it } from 'vitest'
import { makeGrammar, makeWord, seededRandom } from '../test/factories.ts'
import { pickQuestions, presentQuestion, shuffle } from './quiz.ts'

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

describe('shuffle', () => {
  it('要素はそのままで、元の配列を変えない', () => {
    const items = [1, 2, 3, 4, 5]
    const result = shuffle(items, seededRandom(1))
    expect([...result].sort()).toEqual([1, 2, 3, 4, 5])
    expect(items).toEqual([1, 2, 3, 4, 5])
  })
})

describe('pickQuestions', () => {
  it('重複なしで指定した数だけ選ぶ', () => {
    const pool = range(20).map(makeWord)
    const picked = pickQuestions(pool, 10, seededRandom(2))
    expect(picked).toHaveLength(10)
    expect(new Set(picked.map((q) => q.id)).size).toBe(10)
  })

  it('候補が少ないときは、あるだけ選ぶ', () => {
    const pool = range(3).map(makeWord)
    expect(pickQuestions(pool, 10, seededRandom(3))).toHaveLength(3)
  })

  it('単語と文法の比率は候補の数に比例する（2：1なら単語が約2/3）', () => {
    const pool = [...range(100).map(makeWord), ...range(50).map(makeGrammar)]
    const random = seededRandom(4)
    let words = 0
    let total = 0
    for (let i = 0; i < 1000; i++) {
      const picked = pickQuestions(pool, 10, random)
      words += picked.filter((q) => q.type === 'word').length
      total += picked.length
    }
    expect(words / total).toBeCloseTo(2 / 3, 1)
  })
})

describe('presentQuestion', () => {
  it('選択肢を並べ替えても、正解の位置は元の正解を指す', () => {
    const questions = [makeWord(1), makeGrammar(1)]
    for (let seed = 0; seed < 50; seed++) {
      for (const q of questions) {
        const presented = presentQuestion(q, seededRandom(seed))
        expect(presented.choices[presented.correctIndex]).toBe(
          q.choices[q.answer],
        )
        expect([...presented.choices].sort()).toEqual([...q.choices].sort())
      }
    }
  })

  it('並び順は乱数によって変わる', () => {
    const q = makeWord(1)
    const orders = new Set(
      range(20).map((seed) =>
        presentQuestion(q, seededRandom(seed)).choices.join(','),
      ),
    )
    expect(orders.size).toBeGreaterThan(1)
  })
})
