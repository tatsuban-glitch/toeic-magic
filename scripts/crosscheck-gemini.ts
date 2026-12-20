/**
 * クロスチェックを自動で行う：書き出し → Gemini APIで解答 → 突き合わせ を1回で行う。
 * 手作業の questions:export → 貼り付け → questions:import の代わりに使う。
 *
 * 使い方：npm run questions:crosscheck -- content/raw/word-01.json
 * 準備：.env に GEMINI_API_KEY を書く（.env.example を参照）。自分のPCでだけ動かす
 * 出力：content/crosscheck/word-01.prompt.txt、word-01.answers.txt（Geminiの回答そのまま）
 *       content/checked/word-01.json、content/rejected/word-01.json
 */
import { existsSync } from 'node:fs'
import { buildCrossCheckPrompt } from './lib/quality.ts'
import { askGemini, readGeminiConfig } from './lib/gemini.ts'
import { importAnswers } from './lib/crosscheck.ts'
import { contentPath, readQuestions, requireArgs, writeText } from './lib/io.ts'

const [source] = requireArgs(
  1,
  'npm run questions:crosscheck -- <問題ファイル>',
)

if (existsSync('.env')) process.loadEnvFile('.env')

let config
try {
  config = readGeminiConfig(process.env)
} catch (error) {
  console.error((error as Error).message)
  process.exit(1)
}

const questions = readQuestions(source)
const prompt = buildCrossCheckPrompt(questions)
const promptFile = contentPath(source, 'crosscheck', '.prompt.txt')
const answersFile = contentPath(source, 'crosscheck', '.answers.txt')
writeText(promptFile, prompt)

console.log(`${questions.length}問を ${config.model} に解かせている…`)
try {
  const answer = await askGemini(prompt, config, {
    onRetry: (status, waitMs) =>
      console.warn(
        `Geminiが一時的なエラー（${status}）を返した。${waitMs / 1000}秒後に再試行する`,
      ),
  })
  writeText(answersFile, answer.endsWith('\n') ? answer : `${answer}\n`)
} catch (error) {
  console.error((error as Error).message)
  process.exit(1)
}
console.log(`回答を保存した：${answersFile}`)

await importAnswers(source)
