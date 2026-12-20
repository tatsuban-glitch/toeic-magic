/**
 * クロスチェック（品質方針の3段階目）の1：正解を伏せた問題文を書き出す。
 *
 * 使い方：npm run questions:export -- content/raw/word-01.json
 * 出力：content/crosscheck/word-01.prompt.txt（中身を別会社のAIに貼る）
 */
import { buildCrossCheckPrompt } from './lib/quality.ts'
import { contentPath, readQuestions, requireArgs, writeText } from './lib/io.ts'

const [source] = requireArgs(1, 'npm run questions:export -- <問題ファイル>')
const questions = readQuestions(source)
const out = contentPath(source, 'crosscheck', '.prompt.txt')

writeText(out, buildCrossCheckPrompt(questions))
console.log(`${questions.length}問を書き出した：${out}`)
console.log(
  'このファイルの中身を別会社のAIに貼り、返ってきた回答を次のファイルに保存する：',
)
console.log(`  ${contentPath(source, 'crosscheck', '.answers.txt')}`)
