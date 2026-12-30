/**
 * 選んだ敵の絵を、アプリで使う軽い画像（WebP、384px）にする（#62）。
 *
 * 使い方：npm run art:optimize -- <敵の種類> <番号>
 *   例：npm run art:optimize -- slime 1
 * 入力：content/art/raw/<種類>-<番号>.png
 * 出力：src/assets/enemies/<種類>.webp
 */
import { mkdirSync, statSync } from 'node:fs'
import sharp from 'sharp'
import { requireArgs } from './lib/io.ts'

const [kind, no] = requireArgs(2, 'npm run art:optimize -- <敵の種類> <番号>')
const input = `content/art/raw/${kind}-${no}.png`
const output = `src/assets/enemies/${kind}.webp`

mkdirSync('src/assets/enemies', { recursive: true })
// 表示は高さ約120px。高精細な画面（3倍）でもぼやけない大きさにする
await sharp(input)
  .trim()
  .resize(384, 384, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .webp({ quality: 82, alphaQuality: 90 })
  .toFile(output)
console.log(`${output}（${Math.round(statSync(output).size / 1024)}KB）`)
