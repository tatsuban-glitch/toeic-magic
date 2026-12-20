/**
 * クロスチェック（品質方針の3段階目）の2：別会社のAIの回答と正解を突き合わせる。
 *
 * 使い方：npm run questions:import -- content/raw/word-01.json
 * 入力：content/crosscheck/word-01.answers.txt（AIの回答を貼ったファイル）
 * 出力：content/checked/word-01.json（一致した問題）
 *       content/rejected/word-01.json（一致しなかった問題。除外の記録）
 */
import { existsSync, readFileSync } from 'node:fs'
import { LABELS, compareAnswers, parseAnswers } from './lib/quality.ts'
import { contentPath, readQuestions, requireArgs, writeJson } from './lib/io.ts'

const [source] = requireArgs(1, 'npm run questions:import -- <問題ファイル>')
const answersFile = contentPath(source, 'crosscheck', '.answers.txt')
if (!existsSync(answersFile)) {
  console.error(`回答のファイルがない：${answersFile}`)
  process.exit(1)
}

const questions = readQuestions(source)
const answers = parseAnswers(readFileSync(answersFile, 'utf8'))
if (answers.size < questions.length) {
  console.warn(
    `注意：回答が${answers.size}問分しか読み取れなかった（問題は${questions.length}問）。回答のない問題は除外する`,
  )
}

const { passed, rejected } = compareAnswers(questions, answers)
const checkedFile = contentPath(source, 'checked', '.json')
const rejectedFile = contentPath(source, 'rejected', '.json')
writeJson(checkedFile, passed)
writeJson(
  rejectedFile,
  rejected.map(({ question, otherAnswer }) => ({
    ...question,
    otherAnswer: otherAnswer === null ? null : LABELS[otherAnswer],
  })),
)

console.log(`一致：${passed.length}問 → ${checkedFile}`)
console.log(`除外：${rejected.length}問 → ${rejectedFile}`)
for (const { question, otherAnswer } of rejected) {
  const other = otherAnswer === null ? '回答なし' : LABELS[otherAnswer]
  console.log(
    `  ${question.id} ${question.prompt}：正解 ${LABELS[question.answer]}、AIの回答 ${other}`,
  )
}
