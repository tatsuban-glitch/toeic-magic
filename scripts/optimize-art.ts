/**
 * 選んだ絵を、アプリで使う軽い画像（WebP）にする（#62・#64）。
 *
 * 使い方：npm run art:optimize -- <絵の名前> <番号>
 *   例：npm run art:optimize -- slime 1 ／ title 1 ／ bg-slime 2
 * 入力：content/art/raw/<名前>-<番号>.png
 * 出力と大きさ：scripts/lib/art-targets.ts
 */
import { mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname } from 'node:path'
import sharp from 'sharp'
import { type ArtPrompts, resolveTarget } from './lib/art-targets.ts'
import { requireArgs } from './lib/io.ts'

const [name, no] = requireArgs(2, 'npm run art:optimize -- <絵の名前> <番号>')
const prompts = JSON.parse(
  readFileSync('content/art/prompts.json', 'utf8'),
) as ArtPrompts
const target = resolveTarget(name, prompts)
if (!target) {
  console.error(`絵の名前がない：${name}`)
  process.exit(1)
}
const { file, width, height, fit, quality } = target.output
mkdirSync(dirname(file), { recursive: true })

let image = sharp(`content/art/raw/${name}-${no}.png`)
// 背景透明の絵は、周りの余白を切ってから枠に収める
if (target.shape.transparent) image = image.trim()
await image
  .resize(width, height, {
    fit,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .webp({ quality, alphaQuality: 90 })
  .toFile(file)
console.log(`${file}（${Math.round(statSync(file).size / 1024)}KB）`)
