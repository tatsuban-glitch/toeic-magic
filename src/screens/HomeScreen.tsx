import titleArt from '../assets/title.webp'
import type { ReactNode } from 'react'
import styles from './screens.module.css'

type Props = {
  /** 復習できる（間違えた）問題の数 */
  reviewCount: number
  /** 次の復習日と数（今日の復習がないとき表示する、#87） */
  nextReview?: string
  /** 効果音がオンか */
  sound: boolean
  onToggleSound: () => void
  onStart: () => void
  onReview: () => void
  onRecord: () => void
  onSpellbook: () => void
  onGacha?: () => void
  onGear?: () => void
  /** レベル・ミッションの表示（#78・#80） */
  profile?: ReactNode
}

export function HomeScreen({
  reviewCount,
  nextReview,
  sound,
  onToggleSound,
  onStart,
  onReview,
  onRecord,
  onSpellbook,
  onGacha,
  onGear,
  profile,
}: Props) {
  return (
    <main className={styles.screen}>
      {/* タイトルの絵（#64）。飾りなので読み上げない */}
      <img
        className={styles.titleArt}
        src={titleArt}
        alt=""
        width={640}
        height={480}
      />
      <h1 className={styles.title}>英語と魔法の物語</h1>
      <p className={styles.lead}>
        TOEICの単語と文法で敵を倒そう。
        <br />
        正解で攻撃、まちがえるとダメージ。
      </p>
      <button type="button" className={styles.primary} onClick={onStart}>
        バトル開始
      </button>
      {profile}
      <button
        type="button"
        className={styles.secondary}
        onClick={onReview}
        disabled={reviewCount === 0}
        aria-describedby={reviewCount === 0 ? 'review-note' : undefined}
      >
        復習（{reviewCount}問）
      </button>
      {reviewCount === 0 && (
        <p id="review-note" className={styles.note}>
          {nextReview
            ? `今日復習する問題はない。次の復習は ${nextReview}。忘却曲線にそって、覚え直すのにちょうどよい日に出てくる。`
            : '間違えた問題がまだないので、復習はできません。バトルで間違えた問題が、ここに出てきます。'}
        </p>
      )}
      {onGacha && (
        <button type="button" className={styles.secondary} onClick={onGacha}>
          ガチャ
        </button>
      )}
      {onGear && (
        <button type="button" className={styles.secondary} onClick={onGear}>
          装備・ペット
        </button>
      )}
      <button type="button" className={styles.secondary} onClick={onSpellbook}>
        魔法書
      </button>
      <button type="button" className={styles.secondary} onClick={onRecord}>
        学習記録
      </button>
      <button
        type="button"
        className={styles.soundToggle}
        onClick={onToggleSound}
        aria-pressed={sound}
      >
        効果音：{sound ? 'オン' : 'オフ'}
      </button>
    </main>
  )
}
