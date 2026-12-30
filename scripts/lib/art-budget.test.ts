import { describe, expect, it } from 'vitest'
import { addImage, emptyLedger, remainingImages } from './art-budget.ts'

describe('画像生成の上限', () => {
  it('2ドルの上限で、1枚0.0336ドルなら59枚まで作れる', () => {
    expect(remainingImages(emptyLedger(), 0.0336)).toBe(59)
  })

  it('作った分だけ残りが減り、上限に達したら0', () => {
    let ledger = emptyLedger()
    for (let i = 0; i < 59; i++) ledger = addImage(ledger, 0.0336)
    expect(ledger.images).toBe(59)
    expect(ledger.estimatedUsd).toBeCloseTo(1.9824)
    expect(remainingImages(ledger, 0.0336)).toBe(0)
  })

  it('上限を超えた記録でも、残りはマイナスにならない', () => {
    expect(remainingImages({ images: 100, estimatedUsd: 3 }, 0.0336)).toBe(0)
  })
})
