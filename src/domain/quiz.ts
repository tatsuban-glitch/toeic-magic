import type { Question } from '../data/schema.ts'

/** 0以上1未満の乱数を返す関数。テストでは固定の値を返す関数に差し替える */
export type Random = () => number

/** 配列を並べ替えた新しい配列を返す（Fisher–Yates法）。元の配列は変えない */
export function shuffle<T>(
  items: readonly T[],
  random: Random = Math.random,
): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/**
 * 問題の候補から、重複なしで最大 count 問を無作為に選ぶ。
 * 候補全体から一様に選ぶので、単語と文法の比率は候補の数に比例する（要件の決定事項2）。
 */
export function pickQuestions(
  pool: readonly Question[],
  count: number,
  random: Random = Math.random,
): Question[] {
  return shuffle(pool, random).slice(0, count)
}

/** 画面に出す形の問題。選択肢は並べ替え済みで、correctIndex は並べ替え後の正解の位置 */
export type PresentedQuestion = {
  question: Question
  choices: string[]
  correctIndex: number
}

/** 選択肢を並べ替えて、画面に出す形にする */
export function presentQuestion(
  question: Question,
  random: Random = Math.random,
): PresentedQuestion {
  const order = shuffle(
    question.choices.map((_, i) => i),
    random,
  )
  return {
    question,
    choices: order.map((i) => question.choices[i]),
    correctIndex: order.indexOf(question.answer),
  }
}
