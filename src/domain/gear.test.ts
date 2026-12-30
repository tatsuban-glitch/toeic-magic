import { describe, expect, it } from 'vitest'
import { makeWord, seededRandom } from '../test/factories.ts'
import { answer, battleStatus, nextTurn, startBattle } from './battle.ts'
import {
  ITEMS,
  RARITY_RATE,
  boost,
  describeEffect,
  rollGacha,
  totalEffect,
} from './gear.ts'

describe('アイテム', () => {
  it('IDはかぶらず、どの枠にもN・R・SRがある', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
    for (const slot of ['staff', 'robe', 'charm', 'pet']) {
      const rarities = new Set(
        ITEMS.filter((i) => i.slot === slot).map((i) => i.rarity),
      )
      expect([...rarities].sort()).toEqual(['N', 'R', 'SR'])
    }
  })

  it('確率の合計は100%', () => {
    expect(RARITY_RATE.N + RARITY_RATE.R + RARITY_RATE.SR).toBe(100)
  })

  it('ガチャはおおよそ決めた確率で出る', () => {
    const random = seededRandom(7)
    const count = { N: 0, R: 0, SR: 0 }
    for (let i = 0; i < 5000; i++) count[rollGacha(random).rarity]++
    expect(count.SR / 5000).toBeGreaterThan(0.08)
    expect(count.SR / 5000).toBeLessThan(0.12)
    expect(count.R / 5000).toBeGreaterThan(0.27)
    expect(count.R / 5000).toBeLessThan(0.33)
  })

  it('効果を足し合わせる。コンボの始まりは小さいほう', () => {
    const total = totalEffect({
      robe: 'stargazer-robe',
      pet: 'mini-dragon',
      staff: 'stardust-staff',
    })
    expect(total).toMatchObject({ hp: 3, firstStrike: 1, comboAt: 2 })
    expect(totalEffect({})).toMatchObject({ hp: 0, comboAt: 0 })
    expect(describeEffect({ hp: 1, firstStrike: 1 })).toBe(
      'HP+1、最初の正解の攻撃+1',
    )
    expect(boost(30, 20)).toBe(36)
    expect(boost(10, 10)).toBe(11)
  })
})

describe('バトルへの効果', () => {
  const pool = Array.from({ length: 10 }, (_, i) => makeWord(i + 1))
  const play = (
    pattern: boolean[],
    bonus = { shield: 0, comboAt: 0, comboDamage: 0, firstStrike: 0 },
  ) => {
    let state = startBattle(pool, 'normal', seededRandom(1), 9, 4, bonus)
    pattern.forEach((correct, i) => {
      const turn = state.turns[state.index]
      state = answer(
        state,
        correct ? turn.correctIndex : (turn.correctIndex + 1) % 4,
      )
      if (i < pattern.length - 1) state = nextTurn(state)
    })
    return state
  }

  it('守り：最初の1回の不正解はダメージを受けない', () => {
    const state = play([false, false], {
      shield: 1,
      comboAt: 0,
      comboDamage: 0,
      firstStrike: 0,
    })
    expect(state.playerHp).toBe(3)
    expect(state.answers[0].blocked).toBe(true)
    expect(state.answers[1].blocked).toBeUndefined()
  })

  it('最初の正解の攻撃が増え、コンボが2問目から始まり、コンボ中の攻撃が増える', () => {
    const state = play([true, true, true], {
      shield: 0,
      comboAt: 2,
      comboDamage: 1,
      firstStrike: 1,
    })
    expect(state.answers.map((a) => a.damage)).toEqual([2, 3, 3])
    expect(state.enemyHp).toBe(1)
  })

  it('効果がなければ今までどおり（1, 1, 2）', () => {
    const state = play([true, true, true])
    expect(state.answers.map((a) => a.damage)).toEqual([1, 1, 2])
    expect(battleStatus(state)).toBe('playing')
  })
})
