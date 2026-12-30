/**
 * 復活の呪文（#82）：学習記録を1つの文字列にして、別の端末やデータを消したあとに戻す。
 * サーバーは使わない。中身は学習記録だけで、名前などの個人情報は入らない。
 *
 * 形式：「TM1.」＋ 記録のJSONを deflate で縮め、URLで使える base64 にしたもの
 */
import { type LearningRecord, toRecord } from './record.ts'

const PREFIX = 'TM1.'

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

async function transform(
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const writer = stream.writable.getWriter()
  // 書き込みの失敗（壊れたデータ）は読み出し側のエラーとして受け取る
  writer.write(bytes).catch(() => {})
  writer.close().catch(() => {})
  return new Uint8Array(await new Response(stream.readable).arrayBuffer())
}

/** 記録を呪文にする */
export async function encodeRecord(record: LearningRecord): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(record))
  const packed = await transform(json, new CompressionStream('deflate-raw'))
  return PREFIX + toBase64Url(packed)
}

/** 呪文を記録に戻す。違う・壊れている呪文なら null */
export async function decodeRecord(
  code: string,
): Promise<LearningRecord | null> {
  const text = code.replace(/\s+/g, '')
  if (!text.startsWith(PREFIX)) return null
  try {
    const packed = fromBase64Url(text.slice(PREFIX.length))
    const json = await transform(packed, new DecompressionStream('deflate-raw'))
    return toRecord(JSON.parse(new TextDecoder().decode(json)))
  } catch {
    return null
  }
}
