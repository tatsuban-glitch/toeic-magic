import type { Question } from '../schema.ts'
import grammar from './grammar.json'
import word from './word.json'

/**
 * 採用済みの問題すべて。
 * 形式はCIの「問題データの検証」で確かめているので、ここでは型だけを付ける。
 */
export const allQuestions = [...word, ...grammar] as Question[]
