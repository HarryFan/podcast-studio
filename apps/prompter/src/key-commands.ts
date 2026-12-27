export type Command =
  | 'next'
  | 'previous'
  | 'scroll-up'
  | 'scroll-down'
  | 'larger'
  | 'smaller'
  | 'mark'

const BY_KEY: Record<string, Command> = {
  ArrowRight: 'next',
  ' ': 'next',
  PageDown: 'next',
  ArrowLeft: 'previous',
  PageUp: 'previous',
  ArrowUp: 'scroll-up',
  ArrowDown: 'scroll-down',
  '+': 'larger',
  '=': 'larger',
  '-': 'smaller',
  r: 'mark',
  R: 'mark',
}

/** 開著注音輸入法時，key 可能是注音符號，要改看按的是哪一顆鍵。 */
const BY_CODE: Record<string, Command> = {
  Space: 'next',
  Equal: 'larger',
  NumpadAdd: 'larger',
  Minus: 'smaller',
  NumpadSubtract: 'smaller',
  KeyR: 'mark',
}

type KeyInput = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'repeat'>

/** R-23。回傳 null 代表不處理，交給瀏覽器。 */
export function getCommand(event: KeyInput): Command | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null
  const isPlainCharacter = /^[\x20-\x7e]$/.test(event.key)
  const command = BY_KEY[event.key] ?? (isPlainCharacter ? undefined : BY_CODE[event.code])
  // 長按 R 只算一次。
  if (!command || (command === 'mark' && event.repeat)) return null
  return command
}
