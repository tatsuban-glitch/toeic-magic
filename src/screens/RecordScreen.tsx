import { type ReactNode, useState } from 'react'
import type { RecordSummary, TypeStats } from '../storage/record.ts'
import styles from './screens.module.css'

type Props = {
  summary: RecordSummary
  onClear: () => void
  onHome: () => void
  /** 忘却曲線の欄（#87） */
  curve?: ReactNode
  /** 復活の呪文の欄（#82） */
  transfer?: ReactNode
}

function percent(stats: TypeStats): string {
  return stats.answered === 0 ? '—' : `${Math.round(stats.accuracy * 100)}%`
}

export function RecordScreen({
  summary,
  onClear,
  onHome,
  curve,
  transfer,
}: Props) {
  const [confirming, setConfirming] = useState(false)
  const rows = [
    { label: '単語', stats: summary.word },
    { label: '文法', stats: summary.grammar },
  ]
  const isEmpty = summary.word.answered + summary.grammar.answered === 0

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>学習記録</h1>
      {rows.map(({ label, stats }) => (
        <section key={label} aria-label={label}>
          <h2 className={styles.subtitle}>{label}</h2>
          <dl className={styles.stats}>
            <div>
              <dt>回答数</dt>
              <dd>{stats.answered}</dd>
            </div>
            <div>
              <dt>正答率</dt>
              <dd>{percent(stats)}</dd>
            </div>
          </dl>
        </section>
      ))}
      <dl className={styles.stats}>
        <div className={styles.wide}>
          <dt>復習中の問題</dt>
          <dd>{summary.wrongCount}問</dd>
        </div>
      </dl>
      {curve}
      <p className={styles.note}>
        記録はこのブラウザの中だけに保存され、外部には送信されません。
      </p>
      {transfer}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={onHome}>
          ホームへ
        </button>
        {confirming ? (
          <div
            role="alertdialog"
            aria-label="記録の削除の確認"
            className={styles.confirm}
          >
            <p>学習記録をすべて消します。元に戻せません。よろしいですか？</p>
            <button
              type="button"
              className={styles.danger}
              onClick={() => {
                onClear()
                setConfirming(false)
              }}
            >
              消す
            </button>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => setConfirming(false)}
            >
              やめる
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={styles.secondary}
            onClick={() => setConfirming(true)}
            disabled={isEmpty && summary.wrongCount === 0}
          >
            記録を消す
          </button>
        )}
      </div>
    </main>
  )
}
