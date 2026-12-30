import { describe, expect, it } from 'vitest'
import { makeWord, seededRandom } from '../test/factories.ts'
import { answer, nextTurn, startBattle } from './battle.ts'
import {
  battleStars,
  levelInfo,
  missions,
  playerMaxHp,
  previousDate,
  starText,
} from './progress.ts'

describe('経験値とレベル', () => {
  it('レベル1→2は100、2→3は200…と必要な経験値が増える', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, current: 0, needed: 100 })
    expect(levelInfo(99).level).toBe(1)
    expect(levelInfo(100)).toMatchObject({ level: 2, current: 0, needed: 200 })
    expect(levelInfo(350)).toMatchObject({ level: 3, current: 50 })
  })

  it('レベルで称号が変わり、5と10で自分のHPが増える', () => {
    expect(levelInfo(0).title).toBe('見習い魔法使い')
    expect(levelInfo(1000).title).toBe('魔法使い') // Lv5
    expect(playerMaxHp(4)).toBe(4)
    expect(playerMaxHp(5)).toBe(5)
    expect(playerMaxHp(10)).toBe(6)
  })
})

describe('星3評価', () => {
  const pool = Array.from({ length: 10 }, (_, i) => makeWord(i + 1))
  const play = (pattern: boolean[]) => {
    let state = startBattle(pool, 'normal', seededRandom(1), 5)
    pattern.forEach((correct, i) => {
      const turn = state.turns[state.index]
      const pick = correct ? turn.correctIndex : (turn.correctIndex + 1) % 4
      state = answer(state, pick)
      if (i < pattern.length - 1) state = nextTurn(state)
    })
    return battleStars(state)
  }

  it('ノーダメージで勝てば星3つ', () => {
    expect(play([true, true, true, true]).stars).toBe(3)
  })

  it('ダメージ1回なら星2つ、2回なら星1つ', () => {
    expect(play([false, true, true, true, true])).toMatchObject({
      won: true,
      fewMisses: true,
      noDamage: false,
      stars: 2,
    })
    expect(play([false, false, true, true, true, true]).stars).toBe(1)
  })

  it('負けたら星は0', () => {
    expect(play([false, false, false, false]).stars).toBe(0)
  })

  it('星の表示', () => {
    expect(starText(2)).toBe('★★☆')
  })
})

describe('デイリーミッション', () => {
  it('進み具合は目標で頭打ちにする', () => {
    const list = missions({
      date: '2026-12-30',
      correct: 9,
      wins: 0,
      maxCombo: 2,
      rewarded: false,
    })
    expect(list.map((m) => [m.progress, m.goal])).toEqual([
      [5, 5],
      [0, 1],
      [2, 3],
    ])
  })

  it('前の日（月またぎ・年またぎ）', () => {
    expect(previousDate('2027-01-01')).toBe('2026-12-31')
    expect(previousDate('2026-03-01')).toBe('2026-02-28')
  })
})
