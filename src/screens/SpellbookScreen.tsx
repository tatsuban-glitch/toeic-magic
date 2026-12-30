import type { Question } from '../data/schema.ts'
import { filledSentence } from '../domain/spellbook.ts'
import styles from './screens.module.css'

type Props = {
  learned: readonly Question[]
  totalWord: number
  totalGrammar: number
  onHome: () => void
}

export function SpellbookScreen({
  learned,
  totalWord,
  totalGrammar,
  onHome,
}: Props) {
  const words = learned.filter((q) => q.type === 'word')
  const grammar = learned.filter((q) => q.type === 'grammar')
  const total = totalWord + totalGrammar

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>魔法書</h1>
      <p className={styles.lead}>
        正解した問題が、覚えた呪文としてここに集まる。
      </p>
      <dl className={styles.stats}>
        <div className={styles.wide}>
          <dt>覚えた呪文</dt>
          <dd>
            {learned.length} / {total}
          </dd>
        </div>
      </dl>

      <section aria-label="単語の呪文">
        <h2 className={styles.subtitle}>
          単語 {words.length} / {totalWord}
        </h2>
        {words.length === 0 ? (
          <p className={styles.note}>まだない。バトルで正解すると増える。</p>
        ) : (
          <ul className={styles.spellList}>
            {words.map((q) => (
              <li key={q.id}>
                <span lang="en" className={styles.spellWord}>
                  {q.prompt}
                </span>
                <span>{q.choices[q.answer]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="文法の呪文">
        <h2 className={styles.subtitle}>
          文法 {grammar.length} / {totalGrammar}
        </h2>
        {grammar.length === 0 ? (
          <p className={styles.note}>まだない。バトルで正解すると増える。</p>
        ) : (
          <ul className={styles.spellList}>
            {grammar.map((q) => {
              const [before, answer, after] = filledSentence(
                q.prompt,
                q.choices[q.answer],
              )
              return (
                <li key={q.id} className={styles.spellSentence}>
                  <span lang="en">
                    {before}
                    <strong className={styles.spellWord}>{answer}</strong>
                    {after}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <button type="button" className={styles.primary} onClick={onHome}>
        ホームへ
      </button>
    </main>
  )
}
