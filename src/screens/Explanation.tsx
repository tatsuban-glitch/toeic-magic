import type { PresentedQuestion } from '../domain/quiz.ts'
import styles from './screens.module.css'

type Props = {
  turn: PresentedQuestion
  correct: boolean
  /** 敵に与えたダメージ */
  damage: number
  /** 続いている正解の数 */
  combo: number
  /** 不正解だが、守りでダメージを防いだ（#84） */
  blocked?: boolean
  /** バトルが決着したか（ボタンの文言を「結果を見る」にする） */
  isLast: boolean
  onNext: () => void
}

export function Explanation({
  turn,
  correct,
  damage,
  combo,
  blocked = false,
  isLast,
  onNext,
}: Props) {
  const { question } = turn
  const answerText = turn.choices[turn.correctIndex]

  return (
    <section className={styles.explanation} aria-label="解説">
      <p className={correct ? styles.correct : styles.wrong} role="status">
        {!correct
          ? blocked
            ? '不正解… でも守りの力でダメージを防いだ'
            : '不正解… ダメージを受けた'
          : damage > 1
            ? combo >= 2
              ? `正解！ ${combo}コンボで${damage}ダメージ`
              : `正解！ 杖の力で${damage}ダメージ`
            : '正解！ 敵に攻撃した'}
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
