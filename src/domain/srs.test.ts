import { describe, expect, it } from 'vitest'
import {
  MASTERED,
  type Reviews,
  addDays,
  boxCounts,
  boxLabel,
  dueIds,
  nextDue,
  updateReview,
} from './srs.ts'

describe('忘却曲線にそった復習', () => {
  it('日付に日数を足す（月・年またぎ）', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2027-02-27', 2)).toBe('2027-03-01')
  })

  it('間違えると段階0・今日が復習日。正解するたびに 1→3→7→14→30日 とのび、最後に習得', () => {
    let reviews: Reviews = updateReview({}, 'w-1', false, '2027-01-01')
    expect(reviews['w-1']).toEqual({ box: 0, due: '2027-01-01', misses: 1 })
    let today = '2027-01-01'
    const dues: string[] = []
    for (let i = 0; i < 5; i++) {
      reviews = updateReview(reviews, 'w-1', true, today)
      today = reviews['w-1'].due
      dues.push(today)
    }
    expect(dues).toEqual([
      '2027-01-02',
      '2027-01-05',
      '2027-01-12',
      '2027-01-26',
      '2027-02-25',
    ])
    reviews = updateReview(reviews, 'w-1', true, today)
    expect(reviews['w-1']).toMatchObject({ box: MASTERED, due: '' })
    expect(dueIds(reviews, '2030-01-01')).toEqual([])
  })

  it('復習日より前に正解しても変えない。どの段階でも間違えたら最初に戻る', () => {
    const reviews: Reviews = {
      'w-1': { box: 3, due: '2027-01-10', misses: 1 },
    }
    expect(updateReview(reviews, 'w-1', true, '2027-01-05')).toBe(reviews)
    expect(updateReview(reviews, 'w-1', false, '2027-01-05')['w-1']).toEqual({
      box: 0,
      due: '2027-01-05',
      misses: 2,
    })
    // 一度も間違えていない問題の正解は、記録しない
    expect(updateReview(reviews, 'w-2', true, '2027-01-05')).toBe(reviews)
  })

  it('今日の復習・次の復習日・段階ごとの数', () => {
    const reviews: Reviews = {
      a: { box: 0, due: '', misses: 1 },
      b: { box: 1, due: '2027-01-01', misses: 1 },
      c: { box: 2, due: '2027-01-03', misses: 1 },
      d: { box: 2, due: '2027-01-03', misses: 1 },
      e: { box: MASTERED, due: '', misses: 1 },
    }
    expect(dueIds(reviews, '2027-01-01')).toEqual(['a', 'b'])
    expect(nextDue(reviews, '2027-01-01')).toEqual({
      date: '2027-01-03',
      count: 2,
    })
    expect(boxCounts(reviews)).toEqual([1, 1, 2, 0, 0, 0, 1])
    expect(boxLabel(0)).toBe('間違えたばかり')
    expect(boxLabel(3)).toBe('7日後に復習')
    expect(boxLabel(MASTERED)).toBe('習得')
  })
})
