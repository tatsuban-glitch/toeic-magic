/**
 * 画像生成の費用の上限（PMの決定：2ドル）。生成した枚数と推定費用を content/art/ledger.json に記録する。
 */

export const BUDGET_USD = 2

export type Ledger = {
  /** これまでに生成した枚数 */
  images: number
  /** 推定費用（米ドル） */
  estimatedUsd: number
}

export function emptyLedger(): Ledger {
  return { images: 0, estimatedUsd: 0 }
}

/** あと何枚作れるか（上限を超えない最大の枚数） */
export function remainingImages(
  ledger: Ledger,
  pricePerImage: number,
  budget: number = BUDGET_USD,
): number {
  return Math.max(
    0,
    Math.floor((budget - ledger.estimatedUsd) / pricePerImage + 1e-9),
  )
}

/** 1枚作ったあとの記録 */
export function addImage(ledger: Ledger, pricePerImage: number): Ledger {
  return {
    images: ledger.images + 1,
    estimatedUsd:
      Math.round((ledger.estimatedUsd + pricePerImage) * 10000) / 10000,
  }
}
