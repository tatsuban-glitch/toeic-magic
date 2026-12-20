/**
 * 抜き取り確認（品質方針の4段階目）：クロスチェックを通った問題から1割を無作為に選ぶ。
 *
 * 使い方：npm run questions:sample -- content/checked/word-01.json
 * 出力：content/review/word-01.md（チェックリスト。Issueのコメントに貼って確認する）
 */
import { buildReviewChecklist, pickSample } from './lib/quality.ts'
import { contentPath, readQuestions, requireArgs, writeText } from './lib/io.ts'

const [source] = requireArgs(
  1,
  'npm run questions:sample -- <クロスチェック済みのファイル>',
)
const questions = readQuestions(source)
const sample = pickSample(questions)
const out = contentPath(source, 'review', '.md')

writeText(out, `${buildReviewChecklist(sample, questions.length)}\n`)
console.log(`${questions.length}問から${sample.length}問を選んだ：${out}`)
console.log('中身をIssueのコメントに貼り、1問ずつ確認する。')
