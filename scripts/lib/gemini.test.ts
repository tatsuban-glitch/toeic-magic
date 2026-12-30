import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_MODEL,
  RETRY_DELAYS,
  askGemini,
  readGeminiConfig,
} from './gemini.ts'

describe('readGeminiConfig', () => {
  it('キーがなければエラーにする', () => {
    expect(() => readGeminiConfig({})).toThrow('GEMINI_API_KEY')
    expect(() => readGeminiConfig({ GEMINI_API_KEY: '  ' })).toThrow()
  })

  it('モデルの指定がなければ既定のモデルを使う', () => {
    expect(readGeminiConfig({ GEMINI_API_KEY: 'k' })).toEqual({
      apiKey: 'k',
      model: DEFAULT_MODEL,
    })
    expect(
      readGeminiConfig({ GEMINI_API_KEY: 'k', GEMINI_MODEL: 'other' }).model,
    ).toBe('other')
  })
})

const config = { apiKey: 'secret', model: 'test-model' }

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status })
}

const sleep = async () => {}

describe('askGemini', () => {
  it('キーをヘッダーで送り、回答の文章をつなげて返す', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        candidates: [
          { content: { parts: [{ text: '1: A\n' }, { text: '2: C\n' }] } },
        ],
      }),
    )
    await expect(askGemini('問題', config, { fetchFn, sleep })).resolves.toBe(
      '1: A\n2: C\n',
    )

    const [url, init] = fetchFn.mock.calls[0]
    expect(String(url)).toContain('/models/test-model:generateContent')
    expect(String(url)).not.toContain('secret')
    expect(new Headers(init?.headers).get('x-goog-api-key')).toBe('secret')
    expect(JSON.parse(String(init?.body)).contents[0].parts[0].text).toBe(
      '問題',
    )
  })

  it('エラーの応答なら、状態コードを含めてエラーにする', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('quota exceeded', { status: 429 }))
    await expect(askGemini('問題', config, { fetchFn, sleep })).rejects.toThrow(
      '429',
    )
  })

  it('回答の文章がなければエラーにする', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ candidates: [] }))
    await expect(askGemini('問題', config, { fetchFn, sleep })).rejects.toThrow(
      '回答の文章がなかった',
    )
  })

  it('混雑のエラーなら、時間を空けて再試行する', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('busy', { status: 503 }))
      .mockResolvedValueOnce(new Response('busy', { status: 429 }))
      .mockResolvedValue(
        jsonResponse({
          candidates: [{ content: { parts: [{ text: '1: A' }] } }],
        }),
      )
    const waits: number[] = []
    const result = await askGemini('問題', config, {
      fetchFn,
      sleep: async (ms) => {
        waits.push(ms)
      },
    })
    expect(result).toBe('1: A')
    expect(waits).toEqual(RETRY_DELAYS.slice(0, 2))
  })

  it('再試行しても混雑が続けば、エラーにする', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => new Response('busy', { status: 503 }))
    await expect(askGemini('問題', config, { fetchFn, sleep })).rejects.toThrow(
      '503',
    )
    expect(fetchFn).toHaveBeenCalledTimes(RETRY_DELAYS.length + 1)
  })

  it('キーの誤りなどは再試行しない', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('bad key', { status: 400 }))
    await expect(askGemini('問題', config, { fetchFn, sleep })).rejects.toThrow(
      '400',
    )
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('無料枠や1日の上限に達した429は、再試行しない', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockImplementation(
        async () =>
          new Response('You exceeded your current quota', { status: 429 }),
      )
    await expect(askGemini('問題', config, { fetchFn, sleep })).rejects.toThrow(
      '429',
    )
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })
})
