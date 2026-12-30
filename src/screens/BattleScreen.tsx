import { HpBar } from '../components/HpBar.tsx'
import {
  type BattleState,
  PLAYER_MAX_HP,
  battleStatus,
  currentTurn,
  isAnswered,
} from '../domain/battle.ts'
import { Explanation } from './Explanation.tsx'
import styles from './screens.module.css'

type Props = {
  battle: BattleState
  onAnswer: (selectedIndex: number) => void
  onNext: () => void
  onFinish: () => void
}

export function BattleScreen({ battle, onAnswer, onNext, onFinish }: Props) {
  const turn = currentTurn(battle)
  const answered = isAnswered(battle)
  const finished = battleStatus(battle) !== 'playing'
  const lastAnswer = answered ? battle.answers[battle.index] : undefined
  const { question } = turn

  return (
    <main className={styles.screen}>
      <div className={styles.hpArea}>
        <HpBar
          label="敵"
          hp={battle.enemyHp}
          max={battle.enemyMaxHp}
          variant="enemy"
        />
        <HpBar
          label="自分"
          hp={battle.playerHp}
          max={PLAYER_MAX_HP}
          variant="player"
        />
      </div>

      <p className={styles.progress}>
        {battle.mode === 'review' && '復習モード ・ '}
        {battle.index + 1} / {battle.turns.length} 問目
      </p>

      <section className={styles.question} aria-label="問題">
        <p className={styles.kind}>
          {question.type === 'word' ? '単語の意味' : '文法（空所に入る語）'}
        </p>
        <p className={styles.prompt}>{question.prompt}</p>
      </section>

      {lastAnswer ? (
        <Explanation
          turn={turn}
          correct={lastAnswer.correct}
          isLast={finished}
          onNext={finished ? onFinish : onNext}
        />
      ) : (
        <div className={styles.choices}>
          {turn.choices.map((choice, i) => (
            <button
              key={choice}
              type="button"
              className={styles.choice}
              onClick={() => onAnswer(i)}
            >
              {choice}
            </button>
          ))}
        </div>
      )}
    </main>
  )
}
