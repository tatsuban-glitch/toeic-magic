import { describe, expect, it } from 'vitest'
import { addProgress, addStageWin, emptyRecord, login } from './record.ts'
import { decodeRecord, encodeRecord } from './transfer.ts'

function sampleRecord() {
  let record = login(emptyRecord(), '2026-12-30').record
  record = {
    ...record,
    answers: Array.from({ length: 300 }, (_, i) => ({
      questionId: `w-${String(i + 1).padStart(4, '0')}`,
      correct: i % 3 !== 0,
      at: `2026-12-30T10:${String(i % 60).padStart(2, '0')}:00.000Z`,
    })),
    reviews: {
      'w-0001': { box: 0, due: '2026-12-30', misses: 1 },
      'g-0002': { box: 3, due: '2027-01-06', misses: 2 },
    },
    clearedStage: 3,
  }
  record = addProgress(record, '2026-12-30', { correct: true, combo: 3 })
  return addStageWin(record, '2026-12-30', 2, 3)
}

describe('復活の呪文', () => {
  it('呪文から戻した記録は元と同じ', async () => {
    const record = sampleRecord()
    const code = await encodeRecord(record)
    expect(code.startsWith('TM1.')).toBe(true)
    expect(code).toMatch(/^TM1\.[A-Za-z0-9_-]+$/)
    expect(await decodeRecord(code)).toEqual(record)
  })

  it('貼り付けで入った空白や改行は無視する', async () => {
    const code = await encodeRecord(sampleRecord())
    const messy = ` ${code.slice(0, 20)}\n${code.slice(20)} `
    expect(await decodeRecord(messy)).toEqual(sampleRecord())
  })

  it('縮めて短くしている（元のJSONより短い）', async () => {
    const record = sampleRecord()
    const code = await encodeRecord(record)
    expect(code.length).toBeLessThan(JSON.stringify(record).length / 2)
  })

  it('違う・壊れた呪文は null', async () => {
    const code = await encodeRecord(sampleRecord())
    expect(await decodeRecord('')).toBeNull()
    expect(await decodeRecord('hello')).toBeNull()
    expect(await decodeRecord('TM1.!!!!')).toBeNull()
    expect(await decodeRecord(code.slice(0, code.length - 10))).toBeNull()
  })
})
