import { Enemy, type EnemyKind } from '../components/Enemy.tsx'
import { HpBar } from '../components/HpBar.tsx'
import {
  type BattleState,
  COMBO_THRESHOLD,
  PLAYER_MAX_HP,
  battleStatus,
  currentTurn,
  isAnswered,
} from '../domain/battle.ts'
import { Explanation } from './Explanation.tsx'
import styles from './screens.module.css'

export type EnemyInfo = { kind: EnemyKind; name: string }

const DEFAULT_ENEMY: EnemyInfo = { kind: 'slime', name: '霧のスライム' }

type Props = {
  battle: BattleState
  enemy?: EnemyInfo
  onAnswer: (selectedIndex: number) => void
  onNext: () => void
  onFinish: () => void
}

export function BattleScreen({
  battle,
  enemy = DEFAULT_ENEMY,
  onAnswer,
  onNext,
  onFinish,
}: Props) {
  const turn = currentTurn(battle)
  const answered = isAnswered(battle)
  const finished = battleStatus(battle) !== 'playing'
  const lastAnswer = answered ? battle.answers[battle.index] : undefined
  const { question } = turn
  const damaged = lastAnswer !== undefined && !lastAnswer.correct

  return (
    <main className={`${styles.screen} ${damaged ? styles.damaged : ''}`}>
      <div className={styles.hpArea}>
        <HpBar
          label="敵"
          caption={enemy.name}
          hp={battle.enemyHp}
          max={battle.enemyMaxHp}
          variant="enemy"
        />
        <Enemy
          kind={enemy.kind}
          name={enemy.name}
          hit={lastAnswer?.correct ?? false}
          damage={lastAnswer?.damage ?? 1}
          defeated={battle.enemyHp <= 0}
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
      {battle.combo >= 2 && (
        <p className={styles.combo} aria-live="polite">
          {battle.combo}コンボ
          {battle.mode === 'normal' && battle.combo >= COMBO_THRESHOLD
            ? '！ 攻撃力アップ'
            : ''}
        </p>
      )}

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
          damage={lastAnswer.damage}
          combo={lastAnswer.combo}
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
