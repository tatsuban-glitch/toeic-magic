/**
 * 問題データの自動チェック（品質方針の2段階目）。
 *
 * 使い方：
 *   npm run questions:validate                      採用済みの問題（src/data/questions）を検証する
 *   npm run questions:validate -- content/raw/x.json 指定したファイルを検証する
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validateQuestions } from '../src/data/validate.ts'

const DEFAULT_DIR = 'src/data/questions'

const files =
  process.argv.length > 2
    ? process.argv.slice(2)
    : readdirSync(DEFAULT_DIR)
        .filter((name) => name.endsWith('.json'))
        .map((name) => join(DEFAULT_DIR, name))

let failed = false

for (const file of files) {
  let data: unknown
  try {
    data = JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    failed = true
    console.error(`NG ${file}: JSONとして読めない（${(e as Error).message}）`)
    continue
  }

  const result = validateQuestions(data)
  if (result.ok) {
    console.log(`OK ${file}: ${result.questions.length}問`)
  } else {
    failed = true
    console.error(`NG ${file}: ${result.errors.length}件のエラー`)
    for (const error of result.errors) console.error(`   ${error}`)
  }
}

process.exit(failed ? 1 : 0)
