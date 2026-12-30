import type { EnemyKind } from '../components/Enemy.tsx'

export type Stage = {
  id: number
  name: string
  kind: EnemyKind
  /** 敵のHP */
  hp: number
  /** 出題する問題の難易度（TOEICの目標スコア）。複数なら混ぜて出す。#68・#72 */
  levels: readonly number[]
  boss?: boolean
}

/**
 * ステージ（#56）。弱い敵から順に倒していき、最後はボス。
 * 敵が強くなるほど、問題の難易度も500点から上がる（#68）。
 * 上限は800点。ボスは700点と800点を混ぜて出す（PMの決定、#70・#72）
 */
export const STAGES: readonly Stage[] = [
  { id: 1, name: '霧のスライム', kind: 'slime', hp: 5, levels: [500] },
  { id: 2, name: '森のゴブリン', kind: 'goblin', hp: 6, levels: [600] },
  { id: 3, name: '石のゴーレム', kind: 'golem', hp: 7, levels: [700] },
  { id: 4, name: '影の魔導士', kind: 'mage', hp: 8, levels: [800] },
  {
    id: 5,
    name: '古の竜',
    kind: 'dragon',
    hp: 9,
    levels: [700, 800],
    boss: true,
  },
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

/** 難易度の表示（例：500点レベル、700〜800点レベル） */
export function levelLabel(stage: Stage): string {
  const min = Math.min(...stage.levels)
  const max = Math.max(...stage.levels)
  return min === max ? `${min}点レベル` : `${min}〜${max}点レベル`
}
