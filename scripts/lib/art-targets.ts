/**
 * 画像生成で作る絵の種類と、その作り方（#62・#64）。
 * - 敵（slime など）：正方形・背景透明 → src/assets/enemies/<種類>.webp
 * - title：タイトルの絵、4:3・背景透明 → src/assets/title.webp
 * - bg-<敵の種類>：その敵のステージの戦闘背景、16:9・不透明 → src/assets/backgrounds/<種類>.webp
 * - app-bg：画面全体の背景、9:16・不透明 → src/assets/app-bg.webp（#65）
 * - item-<ID>：装備・ペットの絵、正方形・背景透明 → src/assets/items/<ID>.webp（#84）
 */
import type { ImageShape } from './gemini.ts'

export type ArtPrompts = {
  style: string
  enemies: Record<string, string>
  title: string
  backgroundStyle: string
  backgrounds: Record<string, string>
  appBackground: string
  itemStyle?: string
  petStyle?: string
  items?: Record<string, string>
  pets?: Record<string, string>
}

export type ArtTarget = {
  name: string
  prompt: string
  shape: ImageShape
  output: {
    file: string
    width: number
    height: number
    /** contain：余白を透明で埋める／cover：はみ出しを切る */
    fit: 'contain' | 'cover'
    quality: number
  }
}

/** 名前から作り方を決める。知らない名前なら undefined */
export function resolveTarget(
  name: string,
  prompts: ArtPrompts,
): ArtTarget | undefined {
  if (name === 'title') {
    return {
      name,
      prompt: `${prompts.style}\n\n${prompts.title}`,
      shape: { aspectRatio: '4:3', transparent: true },
      output: {
        file: 'src/assets/title.webp',
        width: 640,
        height: 480,
        fit: 'contain',
        quality: 82,
      },
    }
  }
  if (name === 'app-bg') {
    return {
      name,
      prompt: prompts.appBackground,
      shape: { aspectRatio: '9:16', transparent: false },
      output: {
        file: 'src/assets/app-bg.webp',
        width: 540,
        height: 960,
        fit: 'cover',
        quality: 70,
      },
    }
  }
  if (name.startsWith('item-')) {
    const id = name.slice(5)
    const item = prompts.items?.[id]
    const pet = prompts.pets?.[id]
    if (!item && !pet) return undefined
    return {
      name,
      prompt: item
        ? `${prompts.itemStyle}\n\n${item}`
        : `${prompts.petStyle}\n\n${pet}`,
      shape: { aspectRatio: '1:1', transparent: true },
      output: {
        file: `src/assets/items/${id}.webp`,
        width: 256,
        height: 256,
        fit: 'contain',
        quality: 82,
      },
    }
  }
  if (name.startsWith('bg-')) {
    const kind = name.slice(3)
    const description = prompts.backgrounds[kind]
    if (!description) return undefined
    return {
      name,
      prompt: `${prompts.backgroundStyle}\n\n${description}`,
      shape: { aspectRatio: '16:9', transparent: false },
      output: {
        file: `src/assets/backgrounds/${kind}.webp`,
        width: 720,
        height: 405,
        fit: 'cover',
        quality: 72,
      },
    }
  }
  const description = prompts.enemies[name]
  if (!description) return undefined
  return {
    name,
    prompt: `${prompts.style}\n\n${description}`,
    shape: { aspectRatio: '1:1', transparent: true },
    output: {
      file: `src/assets/enemies/${name}.webp`,
      width: 384,
      height: 384,
      fit: 'contain',
      quality: 82,
    },
  }
}

/** 作れる絵の名前の一覧（使い方の表示用） */
export function targetNames(prompts: ArtPrompts): string[] {
  return [
    ...Object.keys(prompts.enemies),
    'title',
    'app-bg',
    ...Object.keys(prompts.backgrounds).map((k) => `bg-${k}`),
    ...Object.keys({ ...prompts.items, ...prompts.pets }).map(
      (k) => `item-${k}`,
    ),
  ]
}
