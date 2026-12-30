import { STAGES, type Stage, isUnlocked, levelLabel } from '../domain/stages.ts'
import styles from './screens.module.css'

type Props = {
  clearedStage: number
  onSelect: (stage: Stage) => void
  onHome: () => void
}

export function StageScreen({ clearedStage, onSelect, onHome }: Props) {
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>ステージ選択</h1>
      <p className={styles.lead}>
        敵を倒すと、次のステージに進める。
        <br />
        先へ進むほど、問題が難しくなる。
      </p>
      <ol className={styles.stageList}>
        {STAGES.map((stage) => {
          const unlocked = isUnlocked(stage.id, clearedStage)
          const cleared = stage.id <= clearedStage
          return (
            <li key={stage.id}>
              <button
                type="button"
                className={styles.stage}
                disabled={!unlocked}
                onClick={() => onSelect(stage)}
              >
                <span className={styles.stageNo}>
                  ステージ{stage.id}
                  {stage.boss && ' ・ ボス'} ・ {levelLabel(stage)}
                </span>
                <span className={styles.stageName}>
                  {unlocked ? stage.name : '？？？'}
                </span>
                <span className={styles.stageMeta}>
                  {cleared
                    ? 'クリア済み'
                    : unlocked
                      ? `HP ${stage.hp}`
                      : '前のステージを倒すと解放'}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <button type="button" className={styles.secondary} onClick={onHome}>
        ホームへ
      </button>
    </main>
  )
}
