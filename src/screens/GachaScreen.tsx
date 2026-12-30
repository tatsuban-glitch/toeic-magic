import { useState } from 'react'
import { ItemArt } from '../components/ItemArt.tsx'
import {
  GACHA_COST,
  RARITY_RATE,
  SLOT_LABEL,
  describeEffect,
} from '../domain/gear.ts'
import type { GachaResult } from '../storage/record.ts'
import styles from './screens.module.css'

type Props = {
  stones: number
  /** 1回引く。魔石が足りなければ undefined */
  onPull: () => GachaResult | undefined
  onGear: () => void
  onHome: () => void
}

/** ガチャ（#84）。課金はなく、遊んで貯めた魔石で引く */
export function GachaScreen({ stones, onPull, onGear, onHome }: Props) {
  const [result, setResult] = useState<GachaResult>()
  const canPull = stones >= GACHA_COST

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>魔法のガチャ</h1>
      <p className={styles.stones}>魔石 {stones}</p>
      {result && (
        <section
          key={
            result.record.stones + result.item.id + result.record.items.length
          }
          className={`${styles.gachaResult} ${result.item.rarity === 'SR' ? styles.gachaSr : ''}`}
          aria-label="ガチャの結果"
          role="status"
        >
          <ItemArt item={result.item} size="large" />
          <p className={styles.rarity}>{result.item.rarity}</p>
          <p className={styles.itemName}>
            {result.item.name}（{SLOT_LABEL[result.item.slot]}）
          </p>
          <p className={styles.note}>{describeEffect(result.item.effect)}</p>
          <p className={styles.gachaNew}>
            {result.duplicate
              ? `もう持っていたので、魔石${result.refund}に戻した`
              : 'NEW！ 手に入れた'}
          </p>
        </section>
      )}
      <button
        type="button"
        className={styles.primary}
        disabled={!canPull}
        onClick={() => setResult(onPull())}
      >
        1回引く（魔石{GACHA_COST}）
      </button>
      {!canPull && (
        <p className={styles.note}>
          魔石が足りない。ログイン・ステージの勝利（星の数）・今日のミッション・レベルアップでもらえる。
        </p>
      )}
      <p className={styles.note}>
        出る確率：SR {RARITY_RATE.SR}%　R {RARITY_RATE.R}%　N {RARITY_RATE.N}
        %。もう持っているものが出たら魔石に戻る。お金はかからない。
      </p>
      <button type="button" className={styles.secondary} onClick={onGear}>
        装備・ペット
      </button>
      <button type="button" className={styles.secondary} onClick={onHome}>
        ホームへ
      </button>
    </main>
  )
}
