/**
 * 問題の品質チェック（クロスチェック・抜き取り確認・採用）の判定ロジック。
 * ファイルの読み書きはしない。scripts/ の各スクリプトから使う。
 */
import type { Question } from '../../src/data/schema.ts'

export const LABELS = ['A', 'B', 'C', 'D'] as const

/** 別会社のAIに貼るための、正解を伏せた問題文を作る */
export function buildCrossCheckPrompt(questions: readonly Question[]): string {
  const header = [
    'あなたはTOEICの問題を解く受験者です。次の4択問題をすべて解いてください。',
    '回答は、問題番号と選んだ記号だけを「1: B」の形で1行に1問ずつ書いてください。説明は不要です。',
    '',
  ]
  const body = questions.map((q, i) => {
    const stem =
      q.type === 'word'
        ? `「${q.prompt}」の意味として最も適切なものを選んでください。`
        : `空所に入る最も適切な語句を選んでください。\n${q.prompt}`
    const choices = q.choices.map((c, j) => `  (${LABELS[j]}) ${c}`)
    return [`${i + 1}. ${stem}`, ...choices].join('\n')
  })
  return [...header, body.join('\n\n'), ''].join('\n')
}

/**
 * AIの回答を読み取る。「1: B」「1. b」「１：Ｂ」「1 (B)」などの揺れを許す。
 * 戻り値は「問題番号（1から）→ 選択肢の番号（0〜3）」。
 */
export function parseAnswers(text: string): Map<number, number> {
  const normalized = text
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) =>
      String.fromCharCode(c.charCodeAt(0) - 0xfee0),
    )
    .replace(/[：]/g, ':')
  const answers = new Map<number, number>()
  for (const line of normalized.split(/\r?\n/)) {
    const m = line.match(/^\s*(\d+)\s*[:.)．、]?\s*\(?\s*([A-Da-d])\s*\)?/)
    if (m) {
      answers.set(Number(m[1]), m[2].toUpperCase().charCodeAt(0) - 65)
    }
  }
  return answers
}

export type CrossCheckResult = {
  /** 正解が一致した問題（crossChecked を true にしたもの） */
  passed: Question[]
  /** 一致しなかった、または回答がなかった問題 */
  rejected: { question: Question; otherAnswer: number | null }[]
}

/** 問題の正解と、別のAIの回答を突き合わせる */
export function compareAnswers(
  questions: readonly Question[],
  answers: Map<number, number>,
): CrossCheckResult {
  const result: CrossCheckResult = { passed: [], rejected: [] }
  questions.forEach((q, i) => {
    const other = answers.get(i + 1)
    if (other === q.answer) {
      result.passed.push({
        ...q,
        quality: { ...q.quality, crossChecked: true },
      })
    } else {
      result.rejected.push({ question: q, otherAnswer: other ?? null })
    }
  })
  return result
}

/** 抜き取り確認の対象を、割合 rate（既定1割、最低1問）で無作為に選ぶ */
export function pickSample<T>(
  items: readonly T[],
  random: () => number = Math.random,
  rate = 0.1,
): T[] {
  if (items.length === 0) return []
  const count = Math.max(1, Math.ceil(items.length * rate))
  const pool = [...items]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

/** 抜き取り確認用のチェックリスト（Issueに貼るMarkdown）を作る */
export function buildReviewChecklist(
  sample: readonly Question[],
  total: number,
): string {
  const lines = [
    `## 抜き取り確認（${sample.length}問 / 採用候補${total}問）`,
    '',
    '正解と解説が正しければチェックを付ける。誤りがあれば、問題IDと内容をコメントに書く。',
    '',
  ]
  for (const q of sample) {
    const answer = q.choices[q.answer]
    const detail =
      q.type === 'word'
        ? `${q.explanation.partOfSpeech}／${q.explanation.example.en}／${q.explanation.example.ja}`
        : `${q.explanation.point}／${q.explanation.translation}`
    lines.push(
      `- [ ] \`${q.id}\` ${q.prompt} → **${answer}**（選択肢：${q.choices.join('、')}）`,
      `  - 解説：${detail}`,
    )
  }
  lines.push('', '- 誤りの数：', '- 誤りの比率：')
  return lines.join('\n')
}

/**
 * 採用済みの問題に、新しい問題を加える。
 * reviewedIds に含まれる問題は humanReviewed を true にする。
 * IDが重複する問題は加えずにエラーにする。
 */
export function mergeQuestions(
  adopted: readonly Question[],
  incoming: readonly Question[],
  reviewedIds: ReadonlySet<string>,
): Question[] {
  const ids = new Set(adopted.map((q) => q.id))
  const added = incoming.map((q) => {
    if (ids.has(q.id)) {
      throw new Error(`IDがすでに採用済みの問題と重複している：${q.id}`)
    }
    if (!q.quality.crossChecked) {
      throw new Error(`クロスチェックを通っていない問題は採用できない：${q.id}`)
    }
    ids.add(q.id)
    return reviewedIds.has(q.id)
      ? { ...q, quality: { ...q.quality, humanReviewed: true } }
      : q
  })
  return [...adopted, ...added]
}
