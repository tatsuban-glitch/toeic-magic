/**
 * 敵・タイトル・背景の絵を Gemini API（Nano Banana）で生成する（#62・#64）。
 *
 * 使い方：npm run art:generate -- <絵の名前> [枚数]
 *   例：npm run art:generate -- slime 2 ／ title ／ bg-slime
 * 名前と作り方：scripts/lib/art-targets.ts（指示文は content/art/prompts.json）
 * 出力：content/art/raw/<名前>-<番号>.png
 * 費用：1枚ごとに content/art/ledger.json に記録し、上限（2ドル）を超える生成は始めない
 */
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs'
import { join } from 'node:path'
import {
  readGeminiConfig,
  generateImage,
  IMAGE_PRICE_USD,
} from './lib/gemini.ts'
import {
  BUDGET_USD,
  type Ledger,
  addImage,
  emptyLedger,
  remainingImages,
} from './lib/art-budget.ts'
import {
  type ArtPrompts,
  resolveTarget,
  targetNames,
} from './lib/art-targets.ts'
import { requireArgs } from './lib/io.ts'

const [kind, countArg = '1'] = requireArgs(
  1,
  'npm run art:generate -- <絵の名前> [枚数]',
)
const count = Number(countArg)
const prompts = JSON.parse(
  readFileSync('content/art/prompts.json', 'utf8'),
) as ArtPrompts
const target = resolveTarget(kind, prompts)
if (!target) {
  console.error(
    `絵の名前がない：${kind}（${targetNames(prompts).join(' / ')}）`,
  )
  process.exit(1)
}
if (!Number.isInteger(count) || count < 1 || count > 4) {
  console.error('枚数は1〜4で指定する')
  process.exit(1)
}

if (existsSync('.env')) process.loadEnvFile('.env')
let apiKey: string
try {
  apiKey = readGeminiConfig(process.env).apiKey
} catch (error) {
  console.error((error as Error).message)
  process.exit(1)
}

const ledgerFile = 'content/art/ledger.json'
let ledger: Ledger = existsSync(ledgerFile)
  ? (JSON.parse(readFileSync(ledgerFile, 'utf8')) as Ledger)
  : emptyLedger()

const left = remainingImages(ledger, IMAGE_PRICE_USD)
if (left < count) {
  console.error(
    `上限（${BUDGET_USD}ドル）を超えるので生成しない。これまで ${ledger.images}枚・推定 ${ledger.estimatedUsd}ドル、あと ${left}枚まで`,
  )
  process.exit(1)
}

const outDir = 'content/art/raw'
mkdirSync(outDir, { recursive: true })
const existing = readdirSync(outDir).filter((f) =>
  f.startsWith(`${kind}-`),
).length

for (let i = 1; i <= count; i++) {
  const file = join(outDir, `${kind}-${existing + i}.png`)
  console.log(`${kind} を生成している（${i}/${count}）…`)
  try {
    const png = await generateImage(target.prompt, apiKey, target.shape, {
      onRetry: (status, waitMs) =>
        console.warn(
          `一時的なエラー（${status}）。${waitMs / 1000}秒後に再試行する`,
        ),
    })
    writeFileSync(file, png)
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
  // 課金されるのは画像ができたときだけなので、保存できたら記録する
  ledger = addImage(ledger, IMAGE_PRICE_USD)
  writeFileSync(ledgerFile, `${JSON.stringify(ledger, null, 2)}\n`)
  console.log(`保存した：${file}`)
}
console.log(
  `累計 ${ledger.images}枚・推定 ${ledger.estimatedUsd}ドル（上限 ${BUDGET_USD}ドル）`,
)
