import type { EnemyKind } from '../components/Enemy.tsx'

export type Stage = {
  id: number
  name: string
  kind: EnemyKind
  /** 敵のHP */
  hp: number
  /** 出題する問題の難易度（TOEICの目標スコア）。#68 */
  level: number
  boss?: boolean
}

/**
 * ステージ（#56）。弱い敵から順に倒していき、最後はボス。
 * 敵が強くなるほど、問題の難易度も500点から上がる（#68）。
 * 上限は800点で、ボスも800点の問題で戦う（PMの決定、#70）
 */
export const STAGES: readonly Stage[] = [
  { id: 1, name: '霧のスライム', kind: 'slime', hp: 5, level: 500 },
  { id: 2, name: '森のゴブリン', kind: 'goblin', hp: 6, level: 600 },
  { id: 3, name: '石のゴーレム', kind: 'golem', hp: 7, level: 700 },
  { id: 4, name: '影の魔導士', kind: 'mage', hp: 8, level: 800 },
  { id: 5, name: '古の竜', kind: 'dragon', hp: 9, level: 800, boss: true },
]

/** 復習モードで戦う敵 */
export const REVIEW_ENEMY = { name: '記憶の影', kind: 'mage' as EnemyKind }

/** ステージに挑戦できるか。1面は最初から、それ以降は前のステージを倒すと解放される */
export function isUnlocked(stageId: number, clearedStage: number): boolean {
  return stageId <= clearedStage + 1
}

export function stageById(id: number): Stage | undefined {
  return STAGES.find((s) => s.id === id)
}

/** 次のステージ。最後のステージなら undefined */
export function nextStage(id: number): Stage | undefined {
  return stageById(id + 1)
}
