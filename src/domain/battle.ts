import type { Question } from '../data/schema.ts'
import {
  type PresentedQuestion,
  type Random,
  pickQuestions,
  presentQuestion,
} from './quiz.ts'

/** 敵のHPの初期値（要件の決定事項1） */
export const ENEMY_MAX_HP = 7
/** 自分のHPの初期値（要件の決定事項1） */
export const PLAYER_MAX_HP = 4
/** 1回のバトルで出題する最大の問題数 */
export const MAX_QUESTIONS = 10
/** 通常バトルでこの数だけ続けて正解すると、攻撃が強くなる（コンボ。要件の決定事項6） */
export const COMBO_THRESHOLD = 3
/** コンボ中の正解で与えるダメージ */
export const COMBO_DAMAGE = 2

export type BattleMode = 'normal' | 'review'

/** 装備・ペットからバトルに効く力（#84） */
export type BattleBonus = {
  /** 最初のN回の不正解でダメージを受けない */
  shield: number
  /** コンボが始まる正解の数。0なら既定の COMBO_THRESHOLD */
  comboAt: number
  /** コンボ中のダメージの上乗せ */
  comboDamage: number
  /** バトルの最初の正解のダメージの上乗せ */
  firstStrike: number
}

export const NO_BONUS: BattleBonus = {
  shield: 0,
  comboAt: 0,
  comboDamage: 0,
  firstStrike: 0,
}

export type BattleAnswer = {
  questionId: string
  selectedIndex: number
  correct: boolean
  /** 敵に与えたダメージ（不正解なら0） */
  damage: number
  /** この回答の時点で続いている正解の数（不正解なら0） */
  combo: number
  /** 不正解だったが、装備・ペットの守りでダメージを受けなかった（#84） */
  blocked?: boolean
}

export type BattleState = {
  mode: BattleMode
  /** このバトルで出題する問題（選択肢は並べ替え済み） */
  turns: PresentedQuestion[]
  /** 今の問題の番号（0から） */
  index: number
  enemyMaxHp: number
  enemyHp: number
  /** 自分のHPの最大値（レベルで増える、#80） */
  playerMaxHp: number
  playerHp: number
  /** 今続いている正解の数 */
  combo: number
  answers: BattleAnswer[]
  /** 装備・ペットの力（#84） */
  bonus: BattleBonus
  /** 残っている守りの回数 */
  shieldLeft: number
}

/**
 * バトルの状態。
 * - playing：続いている
 * - won：敵のHPが0になった
 * - lost：自分のHPが0になった
 * - draw：どちらのHPも残ったまま問題がなくなった（復習で問題が少ないときなど）
 */
export type BattleStatus = 'playing' | 'won' | 'lost' | 'draw'

/**
 * バトルを始める。候補から最大10問を選び、選択肢を並べ替える。
 * 敵のHP（既定7、ステージごとに変わる）は、問題がそれより少ないときは問題数に合わせる（全問正解なら倒せるようにする）。
 */
export function startBattle(
  pool: readonly Question[],
  mode: BattleMode = 'normal',
  random: Random = Math.random,
  enemyHp: number = ENEMY_MAX_HP,
  playerHp: number = PLAYER_MAX_HP,
  bonus: BattleBonus = NO_BONUS,
): BattleState {
  if (pool.length === 0) {
    throw new Error('出題できる問題がない')
  }
  const turns = pickQuestions(pool, MAX_QUESTIONS, random).map((q) =>
    presentQuestion(q, random),
  )
  const enemyMaxHp = Math.min(enemyHp, turns.length)
  return {
    mode,
    turns,
    index: 0,
    enemyMaxHp,
    enemyHp: enemyMaxHp,
    playerMaxHp: playerHp,
    playerHp,
    combo: 0,
    answers: [],
    bonus,
    shieldLeft: bonus.shield,
  }
}

/** コンボで攻撃が強くなる正解の数 */
export function comboThreshold(state: BattleState): number {
  return state.bonus.comboAt || COMBO_THRESHOLD
}

/** 今の問題 */
export function currentTurn(state: BattleState): PresentedQuestion {
  return state.turns[state.index]
}

/** 今の問題にもう回答したか */
export function isAnswered(state: BattleState): boolean {
  return state.answers.length > state.index
}

/**
 * 今の問題に回答する。正解なら敵のHPが1（コンボ中は2）減り、不正解なら自分のHPが1減ってコンボが途切れる
 */
export function answer(state: BattleState, selectedIndex: number): BattleState {
  if (battleStatus(state) !== 'playing') {
    throw new Error('バトルはもう終わっている')
  }
  if (isAnswered(state)) {
    throw new Error('この問題にはもう回答した')
  }
  const turn = currentTurn(state)
  if (
    !Number.isInteger(selectedIndex) ||
    selectedIndex < 0 ||
    selectedIndex >= turn.choices.length
  ) {
    throw new Error(`選択肢の番号が正しくない：${selectedIndex}`)
  }
  const correct = selectedIndex === turn.correctIndex
  const combo = correct ? state.combo + 1 : 0
  // 復習モードは全問を解き直すのが目的なので、コンボで攻撃を強くしない
  const boosted = state.mode === 'normal' && combo >= comboThreshold(state)
  const firstCorrect = correct && !state.answers.some((a) => a.correct)
  const damage = !correct
    ? 0
    : (boosted ? COMBO_DAMAGE + state.bonus.comboDamage : 1) +
      (firstCorrect ? state.bonus.firstStrike : 0)
  const blocked = !correct && state.shieldLeft > 0
  return {
    ...state,
    enemyHp: Math.max(0, state.enemyHp - damage),
    playerHp: correct || blocked ? state.playerHp : state.playerHp - 1,
    shieldLeft: blocked ? state.shieldLeft - 1 : state.shieldLeft,
    combo,
    answers: [
      ...state.answers,
      {
        questionId: turn.question.id,
        selectedIndex,
        correct,
        damage,
        combo,
        ...(blocked ? { blocked } : {}),
      },
    ],
  }
}

/** 次の問題に進む。回答前や、バトルが終わったあとは進めない */
export function nextTurn(state: BattleState): BattleState {
  if (!isAnswered(state)) {
    throw new Error('まだ回答していない')
  }
  if (battleStatus(state) !== 'playing') {
    throw new Error('バトルはもう終わっている')
  }
  return { ...state, index: state.index + 1 }
}

export function battleStatus(state: BattleState): BattleStatus {
  if (state.enemyHp <= 0) return 'won'
  if (state.playerHp <= 0) return 'lost'
  if (state.answers.length >= state.turns.length) return 'draw'
  return 'playing'
}

export type BattleSummary = {
  status: BattleStatus
  answered: number
  correct: number
  /** 正答率（0〜1）。1問も答えていなければ0 */
  accuracy: number
}

export function summarize(state: BattleState): BattleSummary {
  const answered = state.answers.length
  const correct = state.answers.filter((a) => a.correct).length
  return {
    status: battleStatus(state),
    answered,
    correct,
    accuracy: answered === 0 ? 0 : correct / answered,
  }
}
