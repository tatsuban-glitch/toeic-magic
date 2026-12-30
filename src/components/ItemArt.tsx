import type { Item } from '../domain/gear.ts'
import styles from './ItemArt.module.css'

// 装備・ペットの絵（画像生成、#84）。ファイル名はアイテムのID
const ART = import.meta.glob<string>('../assets/items/*.webp', {
  eager: true,
  import: 'default',
})

function artOf(id: string): string | undefined {
  return ART[`../assets/items/${id}.webp`]
}

type Props = {
  item: Item
  size?: 'small' | 'medium' | 'large'
}

/** 装備・ペットの絵。名前は周りの文字で伝えるので、絵は飾り（alt=""） */
export function ItemArt({ item, size = 'medium' }: Props) {
  const src = artOf(item.id)
  return (
    <span className={`${styles.art} ${styles[size]} ${styles[item.rarity]}`}>
      {src ? <img src={src} alt="" /> : <span aria-hidden="true">？</span>}
    </span>
  )
}
