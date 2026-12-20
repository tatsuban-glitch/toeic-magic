import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { format, resolveConfig } from 'prettier'
import type { Question } from '../../src/data/schema.ts'
import { validateQuestions } from '../../src/data/validate.ts'

/** 問題ファイルを読み、形式を検証する。不合格ならエラーを表示して終了する */
export function readQuestions(file: string): Question[] {
  const result = validateQuestions(JSON.parse(readFileSync(file, 'utf8')))
  if (!result.ok) {
    console.error(`NG ${file}: 形式のエラーがある。先に直してから実行する`)
    for (const error of result.errors) console.error(`   ${error}`)
    process.exit(1)
  }
  return result.questions
}

export function writeText(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text, 'utf8')
}

/** JSONを書き出す。CIの整形チェックに通るよう、Prettierで整形してから保存する */
export async function writeJson(file: string, data: unknown): Promise<void> {
  const options = (await resolveConfig(file)) ?? {}
  writeText(
    file,
    await format(JSON.stringify(data), { ...options, parser: 'json' }),
  )
}

/** content/raw/word-01.json → content/<folder>/word-01<suffix> */
export function contentPath(
  source: string,
  folder: string,
  suffix: string,
): string {
  return join(
    'content',
    folder,
    `${basename(source, extname(source))}${suffix}`,
  )
}

/** 引数が足りないときに使い方を表示して終了する */
export function requireArgs(count: number, usage: string): string[] {
  const args = process.argv.slice(2)
  if (args.length < count) {
    console.error(`使い方：${usage}`)
    process.exit(1)
  }
  return args
}
