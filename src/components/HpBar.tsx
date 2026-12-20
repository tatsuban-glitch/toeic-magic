import styles from './HpBar.module.css'

type Props = {
  label: string
  hp: number
  max: number
  variant: 'enemy' | 'player'
}

export function HpBar({ label, hp, max, variant }: Props) {
  const percent = max === 0 ? 0 : Math.max(0, (hp / max) * 100)
  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <span>{label}</span>
        <span>
          HP {hp} / {max}
        </span>
      </div>
      <div
        className={styles.track}
        role="meter"
        aria-label={`${label}のHP`}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={hp}
      >
        <div
          className={`${styles.fill} ${styles[variant]}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
