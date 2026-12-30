import { useState } from 'react'
import styles from '../screens/screens.module.css'

type Props = {
  /** 今の記録から呪文を作る */
  onMakeCode: () => Promise<string>
  /** 呪文で記録を戻す。戻せたら true */
  onRestore: (code: string) => Promise<boolean>
}

/** 学習記録画面の「復活の呪文」（#82）。記録の控えと、別の端末への引き継ぎ */
export function TransferPanel({ onMakeCode, onRestore }: Props) {
  const [code, setCode] = useState<string>()
  const [copied, setCopied] = useState<string>()
  const [input, setInput] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState<string>()

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code ?? '')
      setCopied('コピーした。メモやメールに貼って控えておこう')
    } catch {
      setCopied(
        'コピーできなかった。上の呪文を長押しで選んでコピーしてください',
      )
    }
  }

  const restore = async () => {
    setConfirming(false)
    const ok = await onRestore(input)
    setMessage(
      ok
        ? '記録を戻した'
        : '呪文が正しくない。最初から最後まで、そのまま貼り付けてください',
    )
    if (ok) setInput('')
  }

  return (
    <section className={styles.transfer} aria-label="復活の呪文">
      <h2 className={styles.subtitle}>復活の呪文</h2>
      <p className={styles.note}>
        ブラウザのデータを消したときや、別の端末で続けたいときのために、呪文を控えておこう。貼り付ければ記録が戻る。
      </p>
      {code === undefined ? (
        <button
          type="button"
          className={styles.secondary}
          onClick={async () => setCode(await onMakeCode())}
        >
          呪文を作る
        </button>
      ) : (
        <>
          <textarea
            className={styles.code}
            aria-label="あなたの復活の呪文"
            value={code}
            readOnly
            rows={3}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className={styles.secondary} onClick={copy}>
            コピーする
          </button>
          {copied && <p className={styles.note}>{copied}</p>}
        </>
      )}
      <textarea
        className={styles.code}
        aria-label="呪文を貼り付ける"
        placeholder="ここに呪文を貼り付ける（TM1. から始まる）"
        value={input}
        rows={3}
        onChange={(e) => {
          setInput(e.target.value)
          setMessage(undefined)
        }}
      />
      {confirming ? (
        <div
          role="alertdialog"
          aria-label="記録を戻す確認"
          className={styles.confirm}
        >
          <p>今の記録は、呪文の記録に置き換わります。よろしいですか？</p>
          <button type="button" className={styles.danger} onClick={restore}>
            戻す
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
          disabled={input.trim() === ''}
          onClick={() => setConfirming(true)}
        >
          呪文で記録を戻す
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  )
}
