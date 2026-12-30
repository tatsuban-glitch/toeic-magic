/**
 * ガチャと装備・ペット（#84）。課金はなく、遊んで貯めた魔石で引く。
 * ここはアイテムの一覧と、効果・ガチャの計算だけを受け持つ。
 */
import type { Random } from './quiz.ts'

export type Slot = 'staff' | 'robe' | 'charm' | 'pet'
export type Rarity = 'N' | 'R' | 'SR'

/** 装備・ペットの効果。足し合わせて使う */
export type Effect = {
  /** 自分のHPの最大値が増える */
  hp?: number
  /** バトルの最初のN回の不正解で、ダメージを受けない */
  shield?: number
  /** コンボが始まる正解の数（既定3） */
  comboAt?: number
  /** コンボ中のダメージが増える */
  comboDamage?: number
  /** バトルの最初の正解のダメージが増える */
  firstStrike?: number
  /** バトルでもらう経験値が増える（%） */
  xpRate?: number
  /** ステージの勝利でもらう魔石が増える（%） */
  stoneRate?: number
}

export type Item = {
  id: string
  name: string
  slot: Slot
  rarity: Rarity
  effect: Effect
}

export const SLOT_LABEL: Record<Slot, string> = {
  staff: '杖',
  robe: 'ローブ',
  charm: 'お守り',
  pet: 'ペット',
}

export const SLOTS: readonly Slot[] = ['staff', 'robe', 'charm', 'pet']

export const ITEMS: readonly Item[] = [
  {
    id: 'oak-staff',
    name: '樫の杖',
    slot: 'staff',
    rarity: 'N',
    effect: { firstStrike: 1 },
  },
  {
    id: 'stardust-staff',
    name: '星屑の杖',
    slot: 'staff',
    rarity: 'R',
    effect: { comboAt: 2 },
  },
  {
    id: 'dragonbone-staff',
    name: '竜骨の杖',
    slot: 'staff',
    rarity: 'SR',
    effect: { comboDamage: 1 },
  },
  {
    id: 'cloth-robe',
    name: '布のローブ',
    slot: 'robe',
    rarity: 'N',
    effect: { hp: 1 },
  },
  {
    id: 'moonlight-robe',
    name: '月光のローブ',
    slot: 'robe',
    rarity: 'R',
    effect: { shield: 1 },
  },
  {
    id: 'stargazer-robe',
    name: '星詠みのローブ',
    slot: 'robe',
    rarity: 'SR',
    effect: { hp: 2 },
  },
  {
    id: 'clover-charm',
    name: '四つ葉のお守り',
    slot: 'charm',
    rarity: 'N',
    effect: { xpRate: 10 },
  },
  {
    id: 'coin-charm',
    name: '金貨のお守り',
    slot: 'charm',
    rarity: 'R',
    effect: { stoneRate: 20 },
  },
  {
    id: 'sage-charm',
    name: '賢者のお守り',
    slot: 'charm',
    rarity: 'SR',
    effect: { xpRate: 30 },
  },
  {
    id: 'firefly-slime',
    name: 'ほたるスライム',
    slot: 'pet',
    rarity: 'N',
    effect: { stoneRate: 10 },
  },
  {
    id: 'owl',
    name: 'ものしりフクロウ',
    slot: 'pet',
    rarity: 'R',
    effect: { xpRate: 20 },
  },
  {
    id: 'cat',
    name: '黒猫の使い魔',
    slot: 'pet',
    rarity: 'R',
    effect: { shield: 1 },
  },
  {
    id: 'mini-dragon',
    name: 'ちびドラゴン',
    slot: 'pet',
    rarity: 'SR',
    effect: { hp: 1, firstStrike: 1 },
  },
]

export function itemById(id: string): Item | undefined {
  return ITEMS.find((item) => item.id === id)
}

// ---- 魔石とガチャ ----

/** ガチャ1回の魔石 */
export const GACHA_COST = 100
/** 初めての人（古い記録も）に最初から渡す魔石。すぐ1回引けるようにする */
export const STARTING_STONES = 100
/** ログインボーナスの魔石 */
export const STONES_LOGIN = 20
/** ステージの勝利で、星1つあたりの魔石 */
export const STONES_PER_STAR = 10
/** その日のミッションを全部達成したときの魔石 */
export const STONES_DAILY = 50
/** レベルが1上がるごとの魔石 */
export const STONES_LEVEL_UP = 50

/** 出る確率（%）。合計100 */
export const RARITY_RATE: Record<Rarity, number> = { N: 60, R: 30, SR: 10 }
/** かぶったときに戻る魔石 */
export const DUPLICATE_REFUND: Record<Rarity, number> = { N: 20, R: 40, SR: 80 }

/** ガチャを1回引く。まずレアリティを決め、その中から同じ確率で選ぶ */
export function rollGacha(random: Random = Math.random): Item {
  const roll = random() * 100
  const rarity: Rarity =
    roll < RARITY_RATE.SR
      ? 'SR'
      : roll < RARITY_RATE.SR + RARITY_RATE.R
        ? 'R'
        : 'N'
  const pool = ITEMS.filter((item) => item.rarity === rarity)
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]
}

// ---- 効果 ----

export type Equipped = Partial<Record<Slot, string>>

/** 身につけている装備・ペットの効果を足し合わせる。comboAt は一番小さいもの */
export function totalEffect(equipped: Equipped): Required<Effect> {
  const total: Required<Effect> = {
    hp: 0,
    shield: 0,
    comboAt: 0,
    comboDamage: 0,
    firstStrike: 0,
    xpRate: 0,
    stoneRate: 0,
  }
  for (const id of Object.values(equipped)) {
    const effect = id ? itemById(id)?.effect : undefined
    if (!effect) continue
    total.hp += effect.hp ?? 0
    total.shield += effect.shield ?? 0
    total.comboDamage += effect.comboDamage ?? 0
    total.firstStrike += effect.firstStrike ?? 0
    total.xpRate += effect.xpRate ?? 0
    total.stoneRate += effect.stoneRate ?? 0
    if (effect.comboAt) {
      total.comboAt = total.comboAt
        ? Math.min(total.comboAt, effect.comboAt)
        : effect.comboAt
    }
  }
  return total
}

/** 効果の説明（画面に出す） */
export function describeEffect(effect: Effect): string {
  const parts: string[] = []
  if (effect.hp) parts.push(`HP+${effect.hp}`)
  if (effect.shield) parts.push(`最初の${effect.shield}回のダメージを防ぐ`)
  if (effect.comboAt) parts.push(`${effect.comboAt}問続けて正解でコンボ`)
  if (effect.comboDamage) parts.push(`コンボ中の攻撃+${effect.comboDamage}`)
  if (effect.firstStrike) parts.push(`最初の正解の攻撃+${effect.firstStrike}`)
  if (effect.xpRate) parts.push(`経験値+${effect.xpRate}%`)
  if (effect.stoneRate) parts.push(`勝利の魔石+${effect.stoneRate}%`)
  return parts.join('、')
}

/** 割合で増やす（端数は切り捨て） */
export function boost(amount: number, rate: number): number {
  return Math.floor((amount * (100 + rate)) / 100)
}
