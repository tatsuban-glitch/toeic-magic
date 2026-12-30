import type { EnemyKind } from '../components/Enemy.tsx'

export type Stage = {
  id: number
  name: string
  kind: EnemyKind
  /** 敵のHP */
  hp: number
  boss?: boolean
}

/** ステージ（#56）。弱い敵から順に倒していき、最後はボス */
export const STAGES: readonly Stage[] = [
  { id: 1, name: '霧のスライム', kind: 'slime', hp: 5 },
  { id: 2, name: '森のゴブリン', kind: 'goblin', hp: 6 },
  { id: 3, name: '石のゴーレム', kind: 'golem', hp: 7 },
  { id: 4, name: '影の魔導士', kind: 'mage', hp: 8 },
  { id: 5, name: '古の竜', kind: 'dragon', hp: 9, boss: true },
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
