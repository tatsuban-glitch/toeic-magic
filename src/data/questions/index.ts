import type { Question } from '../schema.ts'
import grammar from './grammar.json'
import word from './word.json'

/**
 * 採用済みの問題すべて（500〜800点レベル）。
 * 形式はCIの「問題データの検証」で確かめているので、ここでは型だけを付ける。
 * どのレベルを出すかはステージが決める（src/domain/stages.ts、#68）
 */
export const allQuestions = [...word, ...grammar] as Question[]

/** 指定した難易度（複数なら、そのどれか）の問題だけに絞る */
export function questionsForLevels(
  questions: readonly Question[],
  levels: readonly number[],
): Question[] {
  return questions.filter((q) => levels.includes(q.level))
}
