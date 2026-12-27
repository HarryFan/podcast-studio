import type { NewsItem, Script, StepReport } from '@podcast-studio/contracts'
import { isScriptBlank, SCRIPT_REMINDER } from '@podcast-studio/contracts/host'

export const MAX_LENGTH = 3000

/** 一個表情符號算一個字，跟原生 maxlength 的算法不同。 */
export function countCharacters(text: string): number {
  return Array.from(text).length
}

/** R-17：只留下前 3,000 字，空白也算。 */
export function limitText(text: string): string {
  if (text.length <= MAX_LENGTH) return text
  return Array.from(text).slice(0, MAX_LENGTH).join('')
}

export function formatCount(text: string): string {
  const format = (count: number) => count.toLocaleString('en-US')
  return `${format(countCharacters(text))}／${format(MAX_LENGTH)}`
}

/** 複製一份一般物件，並替每則新聞補上段落。 */
export function copyScript(script: Script, news: Pick<NewsItem, 'id'>[]): Script {
  return {
    opening: script.opening,
    bodies: Object.fromEntries(news.map(({ id }) => [id, script.bodies[id] ?? ''])),
    closing: script.closing,
  }
}

/** 兩份稿子都要先經過 copyScript，段落才會一樣多。 */
export function isSameScript(a: Script, b: Script): boolean {
  return (
    a.opening === b.opening &&
    a.closing === b.closing &&
    Object.keys(a.bodies).every((id) => a.bodies[id] === b.bodies[id])
  )
}

/** R-20：還沒定稿時的步驟狀態。 */
export function createDraftReport(script: Script): StepReport {
  return {
    status: isScriptBlank(script) ? 'not-started' : 'in-progress',
    reminder: SCRIPT_REMINDER,
  }
}
