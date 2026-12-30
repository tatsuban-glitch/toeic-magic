import type { GrammarQuestion, WordQuestion } from '../data/schema.ts'

const quality = {
  generatedBy: 'test',
  crossChecked: true,
  humanReviewed: false,
}

/** テスト用の単語問題を作る。n は通し番号 */
export function makeWord(n: number, level = 500): WordQuestion {
  return {
    id: `w-${String(n).padStart(4, '0')}`,
    type: 'word',
    level,
    prompt: `word${n}`,
    choices: [`正解${n}`, `誤り${n}a`, `誤り${n}b`, `誤り${n}c`],
    answer: 0,
    explanation: {
      partOfSpeech: '名詞',
      example: { en: `Example ${n}.`, ja: `例文${n}。` },
    },
    quality,
  }
}

/** テスト用の文法問題を作る。n は通し番号 */
export function makeGrammar(n: number, level = 500): GrammarQuestion {
  return {
    id: `g-${String(n).padStart(4, '0')}`,
    type: 'grammar',
    level,
    prompt: `Sentence ${n} _____ here.`,
    choices: [`wrong${n}a`, `right${n}`, `wrong${n}b`, `wrong${n}c`],
    answer: 1,
    explanation: { point: `根拠${n}`, translation: `和訳${n}` },
    quality,
  }
}

/** 再現できる乱数（mulberry32）。同じ seed なら同じ並びになる */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
