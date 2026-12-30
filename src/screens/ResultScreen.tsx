import type { BattleStatus, BattleSummary } from '../domain/battle.ts'
import styles from './screens.module.css'

type Props = {
  summary: BattleSummary
  /** 次のステージに進めるとき、その名前 */
  nextStageName?: string
  /** 最後のステージ（ボス）を倒したか */
  allCleared?: boolean
  onNextStage?: () => void
  onRetry: () => void
  onHome: () => void
}

type Headline = { title: string; message: string }

const HEADLINE: Record<BattleStatus, Headline> = {
  won: { title: '勝利！', message: '敵を倒した' },
  lost: { title: '敗北…', message: '力尽きてしまった' },
  draw: { title: '引き分け', message: '敵は逃げていった' },
  playing: { title: '中断', message: '' },
}

export function ResultScreen({
  summary,
  nextStageName,
  allCleared = false,
  onNextStage,
  onRetry,
  onHome,
}: Props) {
  const headline = HEADLINE[summary.status]
  const percent = Math.round(summary.accuracy * 100)

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{headline.title}</h1>
      <p className={styles.lead}>
        {allCleared
          ? '全ステージクリア！ すべての敵を倒した'
          : headline.message}
      </p>
      <dl className={styles.stats}>
        <div>
          <dt>正答数</dt>
          <dd>
            {summary.correct} / {summary.answered}
          </dd>
        </div>
        <div>
          <dt>正答率</dt>
          <dd>{percent}%</dd>
        </div>
      </dl>
      <div className={styles.actions}>
        {nextStageName && onNextStage && (
          <button
            type="button"
            className={styles.primary}
            onClick={onNextStage}
          >
            次のステージへ（{nextStageName}）
          </button>
        )}
        <button
          type="button"
          className={nextStageName ? styles.secondary : styles.primary}
          onClick={onRetry}
        >
          もう一度
        </button>
        <button type="button" className={styles.secondary} onClick={onHome}>
          ホームへ
        </button>
      </div>
    </main>
  )
}
