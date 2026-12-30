import bgDragon from '../assets/backgrounds/dragon.webp'
import bgGoblin from '../assets/backgrounds/goblin.webp'
import bgGolem from '../assets/backgrounds/golem.webp'
import bgMage from '../assets/backgrounds/mage.webp'
import bgSlime from '../assets/backgrounds/slime.webp'
import dragon from '../assets/enemies/dragon.webp'
import goblin from '../assets/enemies/goblin.webp'
import golem from '../assets/enemies/golem.webp'
import mage from '../assets/enemies/mage.webp'
import slime from '../assets/enemies/slime.webp'
import styles from './Enemy.module.css'

export type EnemyKind = 'slime' | 'goblin' | 'golem' | 'mage' | 'dragon'

type Props = {
  kind: EnemyKind
  name: string
  /** 今の問題で攻撃が当たったか（揺れとダメージ表示） */
  hit: boolean
  /** ダメージの量（表示用） */
  damage: number
  defeated: boolean
}

/**
 * 敵の絵（#62）。Gemini API（Nano Banana）で生成し、scripts/optimize-art.ts で縮めたもの。
 * 指示文は content/art/prompts.json。
 */
const ART: Record<EnemyKind, string> = { slime, goblin, golem, mage, dragon }

/** その敵のステージの戦闘背景（#64）。文字や絵が埋もれないよう、少し暗くして使う */
const BACKGROUND: Record<EnemyKind, string> = {
  slime: bgSlime,
  goblin: bgGoblin,
  golem: bgGolem,
  mage: bgMage,
  dragon: bgDragon,
}

/** 絵がないときの予備：図形のシルエット */
function Shape({ kind }: { kind: EnemyKind }) {
  switch (kind) {
    case 'slime':
      return (
        <>
          <path d="M20 92 C14 60 38 26 60 26 C82 26 106 60 100 92 Z" />
          <circle className={styles.eye} cx="48" cy="66" r="5" />
          <circle className={styles.eye} cx="72" cy="66" r="5" />
        </>
      )
    case 'goblin':
      return (
        <>
          <polygon points="22,40 44,54 36,66" />
          <polygon points="98,40 76,54 84,66" />
          <ellipse cx="60" cy="62" rx="28" ry="30" />
          <rect x="40" y="88" width="40" height="8" rx="3" />
          <polygon className={styles.eye} points="46,58 56,62 46,64" />
          <polygon className={styles.eye} points="74,58 64,62 74,64" />
        </>
      )
    case 'golem':
      return (
        <>
          <rect x="38" y="16" width="44" height="32" rx="6" />
          <rect x="24" y="50" width="72" height="34" rx="8" />
          <rect x="12" y="52" width="14" height="30" rx="5" />
          <rect x="94" y="52" width="14" height="30" rx="5" />
          <rect x="34" y="86" width="20" height="10" rx="3" />
          <rect x="66" y="86" width="20" height="10" rx="3" />
          <rect className={styles.eye} x="47" y="28" width="9" height="5" />
          <rect className={styles.eye} x="64" y="28" width="9" height="5" />
        </>
      )
    case 'mage':
      return (
        <>
          <polygon points="60,6 80,44 40,44" />
          <ellipse cx="60" cy="46" rx="30" ry="6" />
          <polygon points="38,50 82,50 96,96 24,96" />
          <circle className={styles.eye} cx="52" cy="60" r="4" />
          <circle className={styles.eye} cx="68" cy="60" r="4" />
        </>
      )
    case 'dragon':
      return (
        <>
          <polygon points="8,30 40,52 30,80" />
          <polygon points="112,30 80,52 90,80" />
          <polygon points="44,18 50,40 38,38" />
          <polygon points="76,18 70,40 82,38" />
          <path d="M36 40 C36 30 84 30 84 40 L80 84 C74 96 46 96 40 84 Z" />
          <polygon className={styles.eye} points="44,52 56,57 44,60" />
          <polygon className={styles.eye} points="76,52 64,57 76,60" />
        </>
      )
  }
}

export function Enemy({ kind, name, hit, damage, defeated }: Props) {
  const classes = [styles.body, hit && styles.hit, defeated && styles.defeated]
    .filter(Boolean)
    .join(' ')
  return (
    <div
      className={styles.stage}
      style={{
        backgroundImage: `linear-gradient(rgb(27 26 46 / 0.25), rgb(27 26 46 / 0.45)), url(${BACKGROUND[kind]})`,
      }}
    >
      {ART[kind] ? (
        <img
          className={`${classes} ${styles.art}`}
          src={ART[kind]}
          alt={name}
          width={384}
          height={384}
          draggable={false}
        />
      ) : (
        <svg
          className={classes}
          viewBox="0 0 120 100"
          role="img"
          aria-label={name}
        >
          <Shape kind={kind} />
        </svg>
      )}
      {hit && (
        <>
          <span className={styles.bolt} aria-hidden="true" />
          <span className={styles.damage} aria-hidden="true">
            -{damage}
          </span>
        </>
      )}
    </div>
  )
}
