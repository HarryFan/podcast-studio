import type { Episode } from '@podcast-studio/contracts'

export const FONT_SIZE_STEP = 8
const MIN_FONT_SIZE = 32
const MAX_FONT_SIZE = 96
const CHARACTERS_PER_MINUTE = 200

export interface Section {
  id: string
  label: string
  text: string
}

/** 開場、每則新聞、結尾。只有空白的段落會跳過。 */
export function getSections({ script, news }: Pick<Episode, 'script' | 'news'>): Section[] {
  return [
    { id: 'opening', label: '開場', text: script.opening },
    ...news.map(({ id, title }) => ({ id, label: title, text: script.bodies[id] ?? '' })),
    { id: 'closing', label: '結尾', text: script.closing },
  ].filter(({ text }) => text.trim() !== '')
}

/** 不算空白字元，無條件進位到秒。 */
export function estimateSeconds(sections: Pick<Section, 'text'>[]): number {
  const count = sections.reduce(
    (total, { text }) => total + Array.from(text.replace(/\s/g, '')).length,
    0,
  )
  return Math.ceil((count * 60) / CHARACTERS_PER_MINUTE)
}

/** 「分:秒」。超過 60 分鐘時分鐘繼續往上加。 */
export function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function clampFontSize(size: number): number {
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, size))
}
