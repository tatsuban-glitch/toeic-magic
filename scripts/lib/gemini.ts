/**
 * Gemini API（generateContent）を呼び出す。クロスチェックの自動化に使う。
 * APIキーはリポジトリに置かず、.env の GEMINI_API_KEY から読む。
 */

export const DEFAULT_MODEL = 'gemini-3.8-flash'

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'

export type GeminiConfig = {
  apiKey: string
  model: string
}

/** 環境変数から設定を読む。キーがなければ、理由を書いたエラーを投げる */
export function readGeminiConfig(
  env: Record<string, string | undefined>,
): GeminiConfig {
  const apiKey = env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY が設定されていない。.env.example をコピーして .env を作り、キーを書き込む',
    )
  }
  return { apiKey, model: env.GEMINI_MODEL?.trim() || DEFAULT_MODEL }
}

type GenerateContentResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[]
}

/** 混雑などの一時的なエラー。時間を空けて再試行する */
const RETRYABLE = new Set([429, 500, 503])
/** 再試行までの待ち時間（ミリ秒）。この回数だけ再試行する */
export const RETRY_DELAYS = [10_000, 30_000, 60_000]

export type AskOptions = {
  fetchFn?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  onRetry?: (status: number, waitMs: number) => void
}

/** プロンプトを送り、返ってきた文章を返す。一時的なエラーなら再試行する */
export async function askGemini(
  prompt: string,
  config: GeminiConfig,
  {
    fetchFn = fetch,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    onRetry,
  }: AskOptions = {},
): Promise<string> {
  const request = () =>
    fetchFn(`${ENDPOINT}/${encodeURIComponent(config.model)}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0 },
      }),
    })

  let response = await request()
  for (const waitMs of RETRY_DELAYS) {
    if (!RETRYABLE.has(response.status)) break
    onRetry?.(response.status, waitMs)
    await sleep(waitMs)
    response = await request()
  }
  if (!response.ok) {
    // 応答の本文にキーは含まれないが、念のため長さを切って表示する
    const detail = (await response.text()).slice(0, 500)
    throw new Error(
      `Gemini APIがエラーを返した（${response.status}）：${detail}`,
    )
  }
  const data = (await response.json()) as GenerateContentResponse
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part.text ?? '')
    .join('')
  if (!text.trim()) {
    throw new Error('Gemini APIの応答に回答の文章がなかった')
  }
  return text
}
