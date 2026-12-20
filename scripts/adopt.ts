/**
 * 採用：抜き取り確認まで終えた問題を、アプリの問題データに加える。
 *
 * 使い方：npm run questions:adopt -- content/checked/word-01.json
 * 入力：content/review/word-01.md（抜き取りでチェックを付けた問題は humanReviewed を true にする）
 * 出力：src/data/questions/word.json または grammar.json に追記
 *
 * 抜き取りで誤りが見つかった問題は、先に content/checked/ のファイルから直すか消しておく。
 */
import { existsSync, readFileSync } from 'node:fs'
import type { Question } from '../src/data/schema.ts'
import { validateQuestions } from '../src/data/validate.ts'
import { mergeQuestions } from './lib/quality.ts'
import { contentPath, readQuestions, requireArgs, writeJson } from './lib/io.ts'

const [source] = requireArgs(
  1,
  'npm run questions:adopt -- <クロスチェック済みのファイル>',
)
const incoming = readQuestions(source)

// チェックリストで「- [x] `w-0001`」とチェックされた問題を、確認済みとして扱う
const reviewFile = contentPath(source, 'review', '.md')
const reviewedIds = new Set<string>()
if (existsSync(reviewFile)) {
  for (const m of readFileSync(reviewFile, 'utf8').matchAll(
    /- \[[xX]\] `([wg]-\d{4})`/g,
  )) {
    reviewedIds.add(m[1])
  }
} else {
  console.warn(`注意：抜き取りのチェックリストがない（${reviewFile}）`)
}

for (const type of ['word', 'grammar'] as const) {
  const items = incoming.filter((q) => q.type === type)
  if (items.length === 0) continue
  const target = `src/data/questions/${type}.json`
  const merged: Question[] = mergeQuestions(
    readQuestions(target),
    items,
    reviewedIds,
  )
  const result = validateQuestions(merged)
  if (!result.ok) {
    console.error(`NG ${target}: 追加すると検証に通らない`)
    for (const error of result.errors) console.error(`   ${error}`)
    process.exit(1)
  }
  await writeJson(target, merged)
  console.log(
    `${target} に${items.length}問を追加した（合計${merged.length}問）`,
  )
}
