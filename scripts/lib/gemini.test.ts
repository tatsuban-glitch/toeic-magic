import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_MODEL, askGemini, readGeminiConfig } from './gemini.ts'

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

describe('askGemini', () => {
  it('キーをヘッダーで送り、回答の文章をつなげて返す', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        candidates: [
          { content: { parts: [{ text: '1: A\n' }, { text: '2: C\n' }] } },
        ],
      }),
    )
    await expect(askGemini('問題', config, fetchFn)).resolves.toBe(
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
    await expect(askGemini('問題', config, fetchFn)).rejects.toThrow('429')
  })

  it('回答の文章がなければエラーにする', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ candidates: [] }))
    await expect(askGemini('問題', config, fetchFn)).rejects.toThrow(
      '回答の文章がなかった',
    )
  })
})
