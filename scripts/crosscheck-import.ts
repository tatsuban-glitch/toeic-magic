/**
 * クロスチェック（品質方針の3段階目）の2：別会社のAIの回答と正解を突き合わせる。
 *
 * 使い方：npm run questions:import -- content/raw/word-01.json
 * 入力：content/crosscheck/word-01.answers.txt（AIの回答を貼ったファイル）
 * 出力：content/checked/word-01.json（一致した問題）
 *       content/rejected/word-01.json（一致しなかった問題。除外の記録）
 */
import { importAnswers } from './lib/crosscheck.ts'
import { requireArgs } from './lib/io.ts'

const [source] = requireArgs(1, 'npm run questions:import -- <問題ファイル>')
await importAnswers(source)
