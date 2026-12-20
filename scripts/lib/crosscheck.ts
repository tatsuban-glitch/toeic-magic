import { existsSync, readFileSync } from 'node:fs'
import { LABELS, compareAnswers, parseAnswers } from './quality.ts'
import { contentPath, readQuestions, writeJson } from './io.ts'

/**
 * content/crosscheck/<name>.answers.txt の回答と正解を突き合わせ、
 * content/checked と content/rejected に書き分ける。
 * questions:import と questions:crosscheck の両方から使う。
 */
export async function importAnswers(source: string): Promise<void> {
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
  await writeJson(checkedFile, passed)
  await writeJson(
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
}
