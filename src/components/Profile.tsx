import type { LevelInfo, Mission } from '../domain/progress.ts'
import styles from './Profile.module.css'

type Props = {
  level: LevelInfo
  missions: Mission[]
  /** その日の全ミッション達成のごほうびを受け取ったか */
  rewarded: boolean
  /** ログインの連続日数 */
  streakDays: number
  /** その日初めて開いたときのボーナス */
  loginBonus?: { xp: number; stones: number }
  /** 魔石（#84） */
  stones: number
}

/** ホームの上に出す、レベル・経験値・ログインボーナス・今日のミッション（#78・#80） */
export function Profile({
  level,
  missions,
  rewarded,
  streakDays,
  loginBonus,
  stones,
}: Props) {
  const percent = Math.round((level.current / level.needed) * 100)
  return (
    <section className={styles.card} aria-label="冒険の記録">
      {loginBonus !== undefined && (
        <p className={styles.bonus} role="status">
          ログインボーナス：連続{streakDays}日目 +{loginBonus.xp} EXP・魔石+
          {loginBonus.stones}
        </p>
      )}
      <div className={styles.levelRow}>
        <span className={styles.level}>Lv.{level.level}</span>
        <span className={styles.title}>{level.title}</span>
        <span className={styles.streak}>
          連続{streakDays}日・魔石 {stones}
        </span>
      </div>
      <div
        className={styles.track}
        role="meter"
        aria-label="経験値"
        aria-valuemin={0}
        aria-valuemax={level.needed}
        aria-valuenow={level.current}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
      <p className={styles.xp}>
        次のレベルまで {level.needed - level.current} EXP
      </p>
      <h2 className={styles.heading}>今日のミッション</h2>
      <ul className={styles.missions} aria-label="今日のミッション">
        {missions.map((m) => {
          const done = m.progress >= m.goal
          return (
            <li key={m.id} className={done ? styles.done : undefined}>
              <span aria-hidden="true">{done ? '✓' : '・'}</span>
              <span className={styles.missionLabel}>{m.label}</span>
              <span>
                {m.progress} / {m.goal}
              </span>
            </li>
          )
        })}
      </ul>
      <p className={styles.reward}>
        {rewarded
          ? '今日のミッションをすべて達成！ +50 EXP を受け取った'
          : 'すべて達成すると +50 EXP'}
      </p>
    </section>
  )
}
