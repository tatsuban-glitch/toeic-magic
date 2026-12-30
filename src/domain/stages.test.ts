import { describe, expect, it } from 'vitest'
import { STAGES, isUnlocked, nextStage } from './stages.ts'

describe('ステージ', () => {
  it('5ステージあり、敵のHPはだんだん増え、最後はボス', () => {
    expect(STAGES).toHaveLength(5)
    const hps = STAGES.map((s) => s.hp)
    expect([...hps].sort((a, b) => a - b)).toEqual(hps)
    expect(STAGES.at(-1)?.boss).toBe(true)
  })

  it('ステージが進むほど難易度が上がり、上限は800点（ボスも800点）', () => {
    expect(STAGES.map((s) => s.level)).toEqual([500, 600, 700, 800, 800])
  })

  it('1面は最初から挑戦でき、それ以降は前のステージを倒すと解放される', () => {
    expect(isUnlocked(1, 0)).toBe(true)
    expect(isUnlocked(2, 0)).toBe(false)
    expect(isUnlocked(2, 1)).toBe(true)
    expect(isUnlocked(5, 4)).toBe(true)
  })

  it('最後のステージの次はない', () => {
    expect(nextStage(1)?.id).toBe(2)
    expect(nextStage(5)).toBeUndefined()
  })
})
