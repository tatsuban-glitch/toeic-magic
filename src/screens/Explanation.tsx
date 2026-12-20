import type { PresentedQuestion } from '../domain/quiz.ts'
import styles from './screens.module.css'

type Props = {
  turn: PresentedQuestion
  correct: boolean
  /** バトルが決着したか（ボタンの文言を「結果を見る」にする） */
  isLast: boolean
  onNext: () => void
}

export function Explanation({ turn, correct, isLast, onNext }: Props) {
  const { question } = turn
  const answerText = turn.choices[turn.correctIndex]

  return (
    <section className={styles.explanation} aria-label="解説">
      <p className={correct ? styles.correct : styles.wrong} role="status">
        {correct ? '正解！ 敵に攻撃した' : '不正解… ダメージを受けた'}
      </p>
      <p>
        正しい答え：<strong>{answerText}</strong>
      </p>
      {question.type === 'word' ? (
        <div className={styles.detail}>
          <p>品詞：{question.explanation.partOfSpeech}</p>
          <p lang="en">{question.explanation.example.en}</p>
          <p>{question.explanation.example.ja}</p>
        </div>
      ) : (
        <div className={styles.detail}>
          <p>{question.explanation.point}</p>
          <p>和訳：{question.explanation.translation}</p>
        </div>
      )}
      <button type="button" className={styles.primary} onClick={onNext}>
        {isLast ? '結果を見る' : '次へ'}
      </button>
    </section>
  )
}
