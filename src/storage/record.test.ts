import { describe, expect, it } from 'vitest'
import {
  MAX_ANSWERS,
  STORAGE_KEY,
  addAnswer,
  clearStage,
  clearRecord,
  emptyRecord,
  loadRecord,
  parseRecord,
  saveRecord,
  summarizeRecord,
} from './record.ts'

const at = '2026-12-20T09:00:00.000Z'
const ok = (questionId: string) => ({ questionId, correct: true, at })
const ng = (questionId: string) => ({ questionId, correct: false, at })

/** テスト用の、メモリ上だけのStorage */
function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  }
}

function brokenStorage(): Storage {
  const fail = () => {
    throw new Error('storage is not available')
  }
  return { ...memoryStorage(), getItem: fail, setItem: fail, removeItem: fail }
}

describe('parseRecord', () => {
  it('保存がなければ空の記録にする', () => {
    expect(parseRecord(null)).toEqual(emptyRecord())
  })

  it('壊れたデータや形式の違うデータは、空の記録として扱う', () => {
    expect(parseRecord('{not json')).toEqual(emptyRecord())
    expect(parseRecord('{"version":2,"answers":[],"wrongIds":[]}')).toEqual(
      emptyRecord(),
    )
    expect(parseRecord('{"version":1,"answers":"x","wrongIds":[]}')).toEqual(
      emptyRecord(),
    )
  })

  it('正しいデータはそのまま読む', () => {
    const record = {
      version: 1,
      answers: [ok('w-0001')],
      wrongIds: ['g-0002'],
      clearedStage: 2,
    }
    expect(parseRecord(JSON.stringify(record))).toEqual(record)
  })

  it('ステージの記録がない古いデータは、どこも倒していないとみなす', () => {
    const old = { version: 1, answers: [], wrongIds: [] }
    expect(parseRecord(JSON.stringify(old)).clearedStage).toBe(0)
  })
})

describe('保存と読み込み', () => {
  it('保存した記録を読み戻せて、消すと空になる', () => {
    const storage = memoryStorage()
    const record = addAnswer(emptyRecord(), ng('w-0001'), 'normal')
    expect(saveRecord(record, storage)).toBe(true)
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(loadRecord(storage)).toEqual(record)
    clearRecord(storage)
    expect(loadRecord(storage)).toEqual(emptyRecord())
  })

  it('localStorageが使えなくても止まらない', () => {
    const storage = brokenStorage()
    expect(loadRecord(storage)).toEqual(emptyRecord())
    expect(saveRecord(emptyRecord(), storage)).toBe(false)
    expect(() => clearRecord(storage)).not.toThrow()
  })
})

describe('addAnswer', () => {
  it('回答を足し、間違えた問題を一覧に入れる（重複させない）', () => {
    let record = addAnswer(emptyRecord(), ng('w-0001'), 'normal')
    record = addAnswer(record, ng('w-0001'), 'normal')
    record = addAnswer(record, ok('g-0001'), 'normal')
    expect(record.answers).toHaveLength(3)
    expect(record.wrongIds).toEqual(['w-0001'])
  })

  it('復習モードで正解した問題は一覧から外す', () => {
    const record = addAnswer(emptyRecord(), ng('w-0001'), 'normal')
    expect(addAnswer(record, ok('w-0001'), 'review').wrongIds).toEqual([])
  })

  it('通常のバトルで正解しても、一覧からは外さない', () => {
    const record = addAnswer(emptyRecord(), ng('w-0001'), 'normal')
    expect(addAnswer(record, ok('w-0001'), 'normal').wrongIds).toEqual([
      'w-0001',
    ])
  })

  it('回答は上限の件数まで残し、古いものから消す', () => {
    let record = emptyRecord()
    record = {
      ...record,
      answers: Array.from({ length: MAX_ANSWERS }, () => ok('w-0001')),
    }
    record = addAnswer(record, ng('g-0009'), 'normal')
    expect(record.answers).toHaveLength(MAX_ANSWERS)
    expect(record.answers.at(-1)?.questionId).toBe('g-0009')
  })

  it('元の記録は変えない', () => {
    const record = emptyRecord()
    addAnswer(record, ng('w-0001'), 'normal')
    expect(record).toEqual(emptyRecord())
  })
})

describe('clearStage', () => {
  it('倒したステージを記録し、手前のステージを倒しても戻らない', () => {
    let record = clearStage(emptyRecord(), 2)
    expect(record.clearedStage).toBe(2)
    record = clearStage(record, 1)
    expect(record.clearedStage).toBe(2)
  })
})

describe('summarizeRecord', () => {
  it('単語・文法別の回答数と正答率、間違えた問題の件数を出す', () => {
    let record = emptyRecord()
    for (const a of [
      ok('w-0001'),
      ng('w-0002'),
      ok('w-0003'),
      ok('w-0004'),
      ng('g-0001'),
    ]) {
      record = addAnswer(record, a, 'normal')
    }
    expect(summarizeRecord(record)).toEqual({
      word: { answered: 4, correct: 3, accuracy: 0.75 },
      grammar: { answered: 1, correct: 0, accuracy: 0 },
      wrongCount: 2,
    })
  })

  it('回答がなければ、正答率は0にする', () => {
    expect(summarizeRecord(emptyRecord()).word).toEqual({
      answered: 0,
      correct: 0,
      accuracy: 0,
    })
  })
})
