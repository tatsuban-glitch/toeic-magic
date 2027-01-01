import { describe, expect, it } from 'vitest'
import {
  MAX_ANSWERS,
  STORAGE_KEY,
  addAnswer,
  addProgress,
  addStageWin,
  clearRecord,
  clearStage,
  emptyRecord,
  loadRecord,
  login,
  parseRecord,
  pullGacha,
  saveRecord,
  summarizeRecord,
  toggleEquip,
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
      wrongIds: [],
      clearedStage: 2,
      reviews: { 'g-0002': { box: 2, due: '2027-01-04', misses: 1 } },
    }
    expect(parseRecord(JSON.stringify(record))).toEqual({
      ...emptyRecord(),
      ...record,
    })
  })

  it('古い記録の「間違えた問題の一覧」は、すぐ復習できる問題として引き継ぐ', () => {
    const old = { version: 1, answers: [], wrongIds: ['w-0001', 'g-0002'] }
    const record = parseRecord(JSON.stringify(old))
    expect(record.wrongIds).toEqual([])
    expect(record.reviews).toEqual({
      'w-0001': { box: 0, due: '', misses: 1 },
      'g-0002': { box: 0, due: '', misses: 1 },
    })
  })

  it('経験値・星・ミッションがない古いデータは、既定の値で読む', () => {
    const old = { version: 1, answers: [], wrongIds: [], clearedStage: 3 }
    const record = parseRecord(JSON.stringify(old))
    expect(record.xp).toBe(0)
    expect(record.stars).toEqual({})
    expect(record.streak).toEqual({ last: '', days: 0 })
  })

  it('ステージの記録がない古いデータは、どこも倒していないとみなす', () => {
    const old = { version: 1, answers: [], wrongIds: [] }
    expect(parseRecord(JSON.stringify(old)).clearedStage).toBe(0)
  })
})

describe('保存と読み込み', () => {
  it('保存した記録を読み戻せて、消すと空になる', () => {
    const storage = memoryStorage()
    const record = addAnswer(emptyRecord(), ng('w-0001'), '2027-01-01')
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
  it('回答を足し、間違えた問題に印を付ける（今日が復習日・段階0）', () => {
    let record = addAnswer(emptyRecord(), ng('w-0001'), '2027-01-01')
    record = addAnswer(record, ng('w-0001'), '2027-01-01')
    record = addAnswer(record, ok('g-0001'), '2027-01-01')
    expect(record.answers).toHaveLength(3)
    expect(record.reviews).toEqual({
      'w-0001': { box: 0, due: '2027-01-01', misses: 2 },
    })
  })

  it('回答は上限の件数まで残し、古いものから消す', () => {
    let record = emptyRecord()
    record = {
      ...record,
      answers: Array.from({ length: MAX_ANSWERS }, () => ok('w-0001')),
    }
    record = addAnswer(record, ng('g-0009'), '2027-01-01')
    expect(record.answers).toHaveLength(MAX_ANSWERS)
    expect(record.answers.at(-1)?.questionId).toBe('g-0009')
  })

  it('元の記録は変えない', () => {
    const record = emptyRecord()
    addAnswer(record, ng('w-0001'), '2027-01-01')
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
      record = addAnswer(record, a, '2027-01-01')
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

describe('やり込み要素（#78〜#80）', () => {
  it('その日初めて開くとログインボーナス。前日に続けて開くと連続日数が増え、間が空くと1日目に戻る', () => {
    const first = login(emptyRecord(), '2026-12-30')
    expect(first.bonus).toEqual({ days: 1, xp: 20, stones: 20 })
    expect(login(first.record, '2026-12-30').bonus).toBeUndefined()
    const next = login(first.record, '2026-12-31')
    expect(next.bonus?.days).toBe(2)
    expect(next.record.xp).toBe(40)
    expect(login(next.record, '2027-01-05').bonus?.days).toBe(1)
  })

  it('正解で経験値10。ミッションを全部達成すると一度だけ +50', () => {
    let record = emptyRecord()
    for (let i = 1; i <= 5; i++) {
      record = addProgress(record, '2026-12-30', { correct: true, combo: i })
    }
    expect(record.xp).toBe(50)
    record = addStageWin(record, '2026-12-30', 1, 3)
    // 勝利30 ＋ 全達成50
    expect(record.xp).toBe(130)
    expect(record.daily.rewarded).toBe(true)
    record = addStageWin(record, '2026-12-30', 1, 1)
    expect(record.xp).toBe(160)
    // 星は最高記録を残す
    expect(record.stars['1']).toBe(3)
  })

  it('日付が変わるとミッションはやり直し', () => {
    let record = addProgress(emptyRecord(), '2026-12-30', {
      correct: true,
      combo: 1,
    })
    record = addProgress(record, '2026-12-31', { correct: true, combo: 1 })
    expect(record.daily).toMatchObject({ date: '2026-12-31', correct: 1 })
  })
})

describe('ガチャと装備・ペット（#84）', () => {
  it('魔石は最初に100。古い記録にも100を渡す', () => {
    expect(emptyRecord().stones).toBe(100)
    const old = { version: 1, answers: [], wrongIds: [] }
    expect(parseRecord(JSON.stringify(old))).toMatchObject({
      stones: 100,
      items: [],
      equipped: {},
    })
  })

  it('ガチャは魔石100で引ける。かぶりは魔石に戻り、足りなければ引けない', () => {
    const always = () => 0.5 // N の1つ目
    const first = pullGacha(emptyRecord(), always)!
    expect(first).toMatchObject({ duplicate: false, refund: 0 })
    expect(first.record.stones).toBe(0)
    expect(first.record.items).toEqual([first.item.id])
    expect(pullGacha(first.record, always)).toBeUndefined()
    const again = pullGacha({ ...first.record, stones: 100 }, always)!
    expect(again).toMatchObject({ duplicate: true, refund: 20 })
    expect(again.record.stones).toBe(20)
    expect(again.record.items).toHaveLength(1)
  })

  it('持っているものだけ身につけられる。同じ枠は入れ替わり、もう一度押すと外れる', () => {
    let record = { ...emptyRecord(), items: ['oak-staff', 'stardust-staff'] }
    record = toggleEquip(record, 'oak-staff')
    expect(record.equipped.staff).toBe('oak-staff')
    record = toggleEquip(record, 'stardust-staff')
    expect(record.equipped.staff).toBe('stardust-staff')
    record = toggleEquip(record, 'stardust-staff')
    expect(record.equipped.staff).toBeUndefined()
    expect(toggleEquip(record, 'owl').equipped.pet).toBeUndefined()
  })

  it('勝利で星1つにつき魔石10。お守りで経験値、ペットで魔石が増える', () => {
    const plain = addStageWin(emptyRecord(), '2026-12-30', 1, 3)
    expect(plain.stones).toBe(130)
    const geared = addStageWin(
      {
        ...emptyRecord(),
        items: ['sage-charm', 'firefly-slime'],
        equipped: { charm: 'sage-charm', pet: 'firefly-slime' },
      },
      '2026-12-30',
      1,
      3,
    )
    expect(geared.xp).toBe(39) // 30 の +30%
    expect(geared.stones).toBe(133) // 30 の +10%
  })

  it('レベルが上がると魔石50', () => {
    const record = { ...emptyRecord(), xp: 95 }
    const next = addProgress(record, '2026-12-30', { correct: true, combo: 1 })
    expect(next.xp).toBe(105)
    expect(next.stones).toBe(150)
  })
})
