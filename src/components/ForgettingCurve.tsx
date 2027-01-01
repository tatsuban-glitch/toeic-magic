import {
  MASTERED,
  type Reviews,
  boxCounts,
  boxLabel,
  dueIds,
  nextDue,
  shortDate,
} from '../domain/srs.ts'
import styles from './ForgettingCurve.module.css'

type Props = {
  reviews: Reviews
  today: string
}

/** 学習記録画面の「忘却曲線」（#87）。段階ごとの数と、次の復習の予定 */
export function ForgettingCurve({ reviews, today }: Props) {
  const counts = boxCounts(reviews)
  const max = Math.max(1, ...counts)
  const due = dueIds(reviews, today).length
  const next = nextDue(reviews, today)
  return (
    <section className={styles.card} aria-label="忘却曲線にそった復習">
      <h2 className={styles.heading}>忘却曲線にそった復習</h2>
      <p className={styles.summary}>
        今日の復習 <strong>{due}</strong>問
        {next && `・次は ${shortDate(next.date)}（${next.count}問）`}
      </p>
      <p className={styles.note}>
        間違えた問題には ✓
        が付き、正解するたびに復習の間隔がのびる（1日→3日→7日→14日→30日→習得）。間違えると最初に戻る。
      </p>
      <ul className={styles.bars}>
        {counts.map((count, box) => (
          <li key={box}>
            <span className={styles.label}>{boxLabel(box)}</span>
            <span className={styles.track}>
              <span
                className={`${styles.fill} ${box === MASTERED ? styles.mastered : ''}`}
                style={{ width: `${(count / max) * 100}%` }}
              />
            </span>
            <span className={styles.count}>{count}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
