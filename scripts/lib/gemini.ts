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

/** プロンプトを1回送り、返ってきた文章を返す */
export async function askGemini(
  prompt: string,
  config: GeminiConfig,
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const response = await fetchFn(
    `${ENDPOINT}/${encodeURIComponent(config.model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0 },
      }),
    },
  )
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
