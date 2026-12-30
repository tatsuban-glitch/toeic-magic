/**
 * 効果音。音のファイルは使わず、Web Audio APIで短い音を作って鳴らす。
 * 設定（オン・オフ）はブラウザ内に保存する。初期はオフ。
 */

const SOUND_KEY = 'toeic-magic:sound'

export type Sfx = 'hit' | 'miss' | 'win' | 'lose'

export function loadSoundEnabled(storage: Storage = localStorage): boolean {
  try {
    return storage.getItem(SOUND_KEY) === 'on'
  } catch {
    return false
  }
}

export function saveSoundEnabled(
  enabled: boolean,
  storage: Storage = localStorage,
): void {
  try {
    storage.setItem(SOUND_KEY, enabled ? 'on' : 'off')
  } catch {
    // 保存できなくても音の設定だけなので止めない
  }
}

/** 鳴らす音：[周波数(Hz), 開始(秒), 長さ(秒)] の並び */
const NOTES: Record<
  Sfx,
  { wave: OscillatorType; notes: [number, number, number][] }
> = {
  hit: {
    wave: 'triangle',
    notes: [
      [660, 0, 0.08],
      [990, 0.07, 0.14],
    ],
  },
  miss: {
    wave: 'sawtooth',
    notes: [
      [180, 0, 0.12],
      [120, 0.1, 0.22],
    ],
  },
  win: {
    wave: 'triangle',
    notes: [
      [523, 0, 0.12],
      [659, 0.12, 0.12],
      [784, 0.24, 0.12],
      [1047, 0.36, 0.3],
    ],
  },
  lose: {
    wave: 'sine',
    notes: [
      [392, 0, 0.2],
      [330, 0.2, 0.2],
      [262, 0.4, 0.4],
    ],
  },
}

let context: AudioContext | null = null

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  context ??= new AudioContext()
  return context
}

export function playSfx(kind: Sfx): void {
  const ctx = audioContext()
  if (!ctx) return
  void ctx.resume()
  const { wave, notes } = NOTES[kind]
  for (const [freq, start, length] of notes) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t = ctx.currentTime + start
    osc.type = wave
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.15, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + length + 0.02)
  }
}
