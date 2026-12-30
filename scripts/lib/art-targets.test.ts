import { describe, expect, it } from 'vitest'
import { type ArtPrompts, resolveTarget, targetNames } from './art-targets.ts'

const prompts: ArtPrompts = {
  style: 'STYLE',
  enemies: { slime: 'SLIME' },
  title: 'TITLE',
  backgroundStyle: 'BG',
  backgrounds: { slime: 'MEADOW' },
  appBackground: 'SKY',
}

describe('resolveTarget', () => {
  it('敵は正方形・背景透明で、敵の画像として保存する', () => {
    const t = resolveTarget('slime', prompts)
    expect(t?.prompt).toBe('STYLE\n\nSLIME')
    expect(t?.shape).toEqual({ aspectRatio: '1:1', transparent: true })
    expect(t?.output.file).toBe('src/assets/enemies/slime.webp')
  })

  it('タイトルは4:3・背景透明', () => {
    const t = resolveTarget('title', prompts)
    expect(t?.prompt).toBe('STYLE\n\nTITLE')
    expect(t?.shape).toEqual({ aspectRatio: '4:3', transparent: true })
  })

  it('背景は16:9・不透明で、はみ出しを切って保存する', () => {
    const t = resolveTarget('bg-slime', prompts)
    expect(t?.prompt).toBe('BG\n\nMEADOW')
    expect(t?.shape).toEqual({ aspectRatio: '16:9', transparent: false })
    expect(t?.output).toMatchObject({
      file: 'src/assets/backgrounds/slime.webp',
      fit: 'cover',
    })
  })

  it('画面全体の背景は9:16・不透明', () => {
    const t = resolveTarget('app-bg', prompts)
    expect(t?.prompt).toBe('SKY')
    expect(t?.shape).toEqual({ aspectRatio: '9:16', transparent: false })
    expect(t?.output.file).toBe('src/assets/app-bg.webp')
  })

  it('知らない名前は undefined', () => {
    expect(resolveTarget('unknown', prompts)).toBeUndefined()
    expect(resolveTarget('bg-unknown', prompts)).toBeUndefined()
  })

  it('作れる絵の名前を一覧にする', () => {
    expect(targetNames(prompts)).toEqual([
      'slime',
      'title',
      'app-bg',
      'bg-slime',
    ])
  })
})
