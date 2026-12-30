import styles from './screens.module.css'

type Props = {
  onStart: () => void
  onRecord: () => void
}

export function HomeScreen({ onStart, onRecord }: Props) {
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>英語と魔法の物語</h1>
      <p className={styles.lead}>
        TOEICの単語と文法で敵を倒そう。
        <br />
        正解で攻撃、まちがえるとダメージ。
      </p>
      <button type="button" className={styles.primary} onClick={onStart}>
        バトル開始
      </button>
      <button type="button" className={styles.secondary} onClick={onRecord}>
        学習記録
      </button>
    </main>
  )
}
