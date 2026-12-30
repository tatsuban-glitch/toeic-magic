import { describe, expect, it } from 'vitest'
import { makeGrammar, makeWord, seededRandom } from '../test/factories.ts'
import {
  type BattleState,
  ENEMY_MAX_HP,
  PLAYER_MAX_HP,
  answer,
  battleStatus,
  currentTurn,
  nextTurn,
  startBattle,
  summarize,
} from './battle.ts'

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const pool = [...range(14).map(makeWord), ...range(6).map(makeGrammar)]

function start(questions = pool): BattleState {
  return startBattle(questions, 'normal', seededRandom(1))
}

/** 今の問題に正解（true）か不正解（false）で答える */
function reply(state: BattleState, correct: boolean): BattleState {
  const turn = currentTurn(state)
  const wrongIndex = (turn.correctIndex + 1) % turn.choices.length
  return answer(state, correct ? turn.correctIndex : wrongIndex)
}

/** 正誤の並びどおりに答えていく。決着したらそこで止める */
function play(state: BattleState, results: boolean[]): BattleState {
  let s = state
  results.forEach((correct, i) => {
    s = reply(s, correct)
    if (i < results.length - 1) s = nextTurn(s)
  })
  return s
}

describe('startBattle', () => {
  it('重複なしの10問と、HPの初期値（敵7・自分4）で始まる', () => {
    const s = start()
    expect(s.turns).toHaveLength(10)
    expect(new Set(s.turns.map((t) => t.question.id)).size).toBe(10)
    expect(s.enemyHp).toBe(ENEMY_MAX_HP)
    expect(s.playerHp).toBe(PLAYER_MAX_HP)
    expect(battleStatus(s)).toBe('playing')
  })

  it('問題が7問より少ないときは、敵のHPを問題数に合わせる', () => {
    const s = start(range(3).map(makeWord))
    expect(s.turns).toHaveLength(3)
    expect(s.enemyHp).toBe(3)
  })

  it('問題がないときは始められない', () => {
    expect(() => start([])).toThrow()
  })
})

describe('answer', () => {
  it('正解すると敵のHPが1減る', () => {
    const s = reply(start(), true)
    expect(s.enemyHp).toBe(ENEMY_MAX_HP - 1)
    expect(s.playerHp).toBe(PLAYER_MAX_HP)
    expect(s.answers[0].correct).toBe(true)
  })

  it('不正解だと自分のHPが1減る', () => {
    const s = reply(start(), false)
    expect(s.enemyHp).toBe(ENEMY_MAX_HP)
    expect(s.playerHp).toBe(PLAYER_MAX_HP - 1)
    expect(s.answers[0].correct).toBe(false)
  })

  it('同じ問題に2回は答えられない', () => {
    const s = reply(start(), true)
    expect(() => reply(s, true)).toThrow()
  })

  it('範囲外の選択肢は選べない', () => {
    expect(() => answer(start(), 4)).toThrow()
    expect(() => answer(start(), -1)).toThrow()
  })
})

describe('nextTurn', () => {
  it('回答すると次の問題に進める', () => {
    const s = nextTurn(reply(start(), true))
    expect(s.index).toBe(1)
  })

  it('回答する前は進めない', () => {
    expect(() => nextTurn(start())).toThrow()
  })
})

describe('勝敗', () => {
  it('連続で正解し続けると、コンボで5問目に勝ち、それ以上は答えられない', () => {
    // ダメージ：1, 1, 2, 2, 2 → 合計8で敵（HP7）を倒す
    const s = play(start(), Array(5).fill(true))
    expect(battleStatus(s)).toBe('won')
    expect(() => nextTurn(s)).toThrow()
  })

  it('4問間違えると負け', () => {
    const s = play(start(), Array(4).fill(false))
    expect(battleStatus(s)).toBe('lost')
    expect(() => nextTurn(s)).toThrow()
  })

  it('6問正解・3問不正解のあと、10問目に正解すると勝ち（10問以内に決着する）', () => {
    const results = [
      true,
      false,
      true,
      true,
      false,
      true,
      true,
      false,
      true,
      true,
    ]
    const s = play(start(), results)
    expect(s.answers).toHaveLength(10)
    expect(battleStatus(s)).toBe('won')
  })

  it('問題が少なく、どちらのHPも残ったまま問題がなくなると引き分け', () => {
    const s = play(start(range(3).map(makeWord)), [true, true, false])
    expect(battleStatus(s)).toBe('draw')
  })
})

describe('コンボ', () => {
  it('3問続けて正解すると、3問目から2ダメージになる', () => {
    const s = play(start(), [true, true, true])
    expect(s.answers.map((a) => a.damage)).toEqual([1, 1, 2])
    expect(s.combo).toBe(3)
    expect(s.enemyHp).toBe(ENEMY_MAX_HP - 4)
  })

  it('不正解でコンボが途切れ、ダメージは1に戻る', () => {
    const s = play(start(), [true, true, true, false, true])
    expect(s.answers.map((a) => a.damage)).toEqual([1, 1, 2, 0, 1])
    expect(s.answers.map((a) => a.combo)).toEqual([1, 2, 3, 0, 1])
  })

  it('復習モードでは、コンボで攻撃は強くならない', () => {
    const review = startBattle(pool, 'review', seededRandom(1))
    const s = play(review, [true, true, true, true])
    expect(s.answers.map((a) => a.damage)).toEqual([1, 1, 1, 1])
  })

  it('敵のHPは0より下にならない', () => {
    const s = play(start(range(3).map(makeWord)), [true, true, true])
    expect(s.enemyHp).toBe(0)
    expect(battleStatus(s)).toBe('won')
  })
})

describe('summarize', () => {
  it('正答数・回答数・正答率を集計する', () => {
    const s = play(start(), [true, false, true, false])
    expect(summarize(s)).toEqual({
      status: 'playing',
      answered: 4,
      correct: 2,
      accuracy: 0.5,
    })
  })

  it('1問も答えていなければ正答率は0', () => {
    expect(summarize(start()).accuracy).toBe(0)
  })
})
