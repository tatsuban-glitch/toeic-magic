import type { Question } from '../schema.ts'
import grammar from './grammar.json'
import word from './word.json'

/** MVPで出題する難易度（目標スコア）。R-02・R-03の受け入れ条件 */
export const TARGET_LEVEL = 500

/**
 * 採用済みの問題すべて。
 * 形式はCIの「問題データの検証」で確かめているので、ここでは型だけを付ける。
 */
export const allQuestions = [...word, ...grammar] as Question[]

/** 出題する難易度の問題だけに絞る */
export function questionsForLevel(
  questions: readonly Question[],
  level: number = TARGET_LEVEL,
): Question[] {
  return questions.filter((q) => q.level === level)
}

/** アプリで出題する問題（500点レベルだけ） */
export const playableQuestions = questionsForLevel(allQuestions)
