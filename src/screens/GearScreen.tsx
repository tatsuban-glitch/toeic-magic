import { ItemArt } from '../components/ItemArt.tsx'
import {
  ITEMS,
  SLOTS,
  SLOT_LABEL,
  type Equipped,
  describeEffect,
  totalEffect,
} from '../domain/gear.ts'
import styles from './screens.module.css'

type Props = {
  items: readonly string[]
  equipped: Equipped
  onToggle: (itemId: string) => void
  onGacha: () => void
  onHome: () => void
}

/** 装備・ペット（#84）。枠ごとに1つ身につける。持っていないものは「？？？」 */
export function GearScreen({
  items,
  equipped,
  onToggle,
  onGacha,
  onHome,
}: Props) {
  const total = describeEffect(totalEffect(equipped))
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>装備・ペット</h1>
      <p className={styles.lead}>
        いまの力：{total || 'なし（ガチャで手に入れて身につけよう）'}
      </p>
      <p className={styles.note}>
        集めた数 {items.length} / {ITEMS.length}
      </p>
      {SLOTS.map((slot) => (
        <section key={slot} aria-label={SLOT_LABEL[slot]}>
          <h2 className={styles.subtitle}>{SLOT_LABEL[slot]}</h2>
          <ul className={styles.gearList}>
            {ITEMS.filter((item) => item.slot === slot).map((item) => {
              if (!items.includes(item.id)) {
                return (
                  <li key={item.id} className={styles.gearLocked}>
                    <span className={styles.gearMystery} aria-hidden="true">
                      ？
                    </span>
                    <span>？？？（{item.rarity}）</span>
                  </li>
                )
              }
              const on = equipped[slot] === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`${styles.gearItem} ${on ? styles.gearOn : ''}`}
                    aria-pressed={on}
                    onClick={() => onToggle(item.id)}
                  >
                    <ItemArt item={item} size="small" />
                    <span className={styles.gearText}>
                      <strong>
                        {item.name}
                        <span className={styles.rarityTag}>{item.rarity}</span>
                      </strong>
                      <span>{describeEffect(item.effect)}</span>
                    </span>
                    <span className={styles.gearState}>
                      {on ? '装備中' : '装備する'}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <button type="button" className={styles.primary} onClick={onGacha}>
        ガチャへ
      </button>
      <button type="button" className={styles.secondary} onClick={onHome}>
        ホームへ
      </button>
    </main>
  )
}
