/**
 * Gemini API（generateContent）を呼び出す。クロスチェックの自動化と、敵の絵の生成に使う。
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

type Part = {
  text?: string
  thought?: boolean
  inlineData?: { mimeType?: string; data?: string }
}

type GenerateContentResponse = {
  candidates?: { content?: { parts?: Part[] } }[]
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

/** generateContent を呼ぶ。一時的なエラーなら再試行し、失敗ならエラーを投げる */
async function generateContent(
  model: string,
  apiKey: string,
  body: unknown,
  {
    fetchFn = fetch,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    onRetry,
  }: AskOptions,
): Promise<GenerateContentResponse> {
  const request = () =>
    fetchFn(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
    })

  let response = await request()
  for (const waitMs of RETRY_DELAYS) {
    if (!RETRYABLE.has(response.status)) break
    // 1日の上限や無料枠の上限に達した429は、待っても回復しないので再試行しない
    if (response.status === 429 && (await isQuotaExceeded(response))) break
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
  return (await response.json()) as GenerateContentResponse
}

async function isQuotaExceeded(response: Response): Promise<boolean> {
  const text = await response.clone().text()
  return /exceeded your current quota|free_tier/i.test(text)
}

function parts(data: GenerateContentResponse): Part[] {
  return (data.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought)
}

/** プロンプトを送り、返ってきた文章を返す。一時的なエラーなら再試行する */
export async function askGemini(
  prompt: string,
  config: GeminiConfig,
  options: AskOptions = {},
): Promise<string> {
  const data = await generateContent(
    config.model,
    config.apiKey,
    {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0 },
    },
    options,
  )
  const text = parts(data)
    .map((part) => part.text ?? '')
    .join('')
  if (!text.trim()) {
    throw new Error('Gemini APIの応答に回答の文章がなかった')
  }
  return text
}

/** 画像生成のモデル。背景を透明にできるのはこのモデルだけ（2026-12時点） */
export const IMAGE_MODEL = 'gemini-nano-banana-3'
/** 1枚あたりの推定費用（米ドル、1K・標準）。上限の計算に使う */
export const IMAGE_PRICE_USD = 0.0336

export type ImageShape = {
  /** 縦横比。例：'1:1'、'16:9' */
  aspectRatio: string
  /** 背景を透明にするか */
  transparent: boolean
}

/** 画像（1K）を1枚作り、PNGのバイト列を返す */
export async function generateImage(
  prompt: string,
  apiKey: string,
  shape: ImageShape,
  options: AskOptions = {},
): Promise<Uint8Array> {
  const data = await generateContent(
    IMAGE_MODEL,
    apiKey,
    {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig: {
          aspectRatio: shape.aspectRatio,
          imageSize: '1K',
          background: shape.transparent ? 'TRANSPARENT' : 'OPAQUE',
        },
      },
    },
    options,
  )
  const image = parts(data).find((p) => p.inlineData?.data)
  if (!image?.inlineData?.data) {
    throw new Error('Gemini APIの応答に画像がなかった')
  }
  return Uint8Array.from(Buffer.from(image.inlineData.data, 'base64'))
}
