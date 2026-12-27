import type { FactCheckResult, Verdict } from '@podcast-studio/contracts'
import { countCharacters, validateUrl } from './news-rules'

/** 表單裡的查核結果，還沒選時 verdict 是空字串。 */
export type CheckInput = Omit<FactCheckResult, 'verdict'> & { verdict: Verdict | '' }
export type CheckErrors = Partial<Record<keyof CheckInput, string>>

const REQUIRED_MESSAGES = {
  verdict: '請選擇查核結果',
  sourceName: '請輸入來源名稱',
  sourceUrl: '請輸入來源網址',
  note: '請說明哪裡有出入',
} satisfies Record<keyof CheckInput, string>

export const CHECK_FIELDS = Object.keys(REQUIRED_MESSAGES) as (keyof CheckInput)[]

export function toCheckInput(result: FactCheckResult | null): CheckInput {
  return result ? { ...result } : { verdict: '', sourceName: '', sourceUrl: '', note: '' }
}

export function trimCheck(input: CheckInput): CheckInput {
  return {
    verdict: input.verdict,
    sourceName: input.sourceName.trim(),
    sourceUrl: input.sourceUrl.trim(),
    note: input.note.trim(),
  }
}

export function isSameCheck(a: CheckInput, b: CheckInput): boolean {
  const left = trimCheck(a)
  const right = trimCheck(b)
  return CHECK_FIELDS.every((field) => left[field] === right[field])
}

export function isRequired(field: keyof CheckInput, verdict: CheckInput['verdict']): boolean {
  if (field === 'verdict') return true
  if (field === 'note') return verdict === 'partly-true'
  return verdict !== '' && verdict !== 'insufficient'
}

/** R-12。傳入的內容要先去掉頭尾空白。 */
export function validateCheck(input: CheckInput): CheckErrors {
  const errors: CheckErrors = {}
  for (const field of CHECK_FIELDS) {
    if (!input[field] && isRequired(field, input.verdict)) errors[field] = REQUIRED_MESSAGES[field]
  }
  if (countCharacters(input.sourceName) > 60) errors.sourceName = '來源名稱最多 60 字'
  if (countCharacters(input.note) > 300) errors.note = '查核說明最多 300 字'

  const urlError = input.sourceUrl ? validateUrl(input.sourceUrl) : undefined
  if (urlError) errors.sourceUrl = urlError
  return errors
}

/** R-13：改選結果後，不再必填的欄位不留「請輸入」類的錯誤，其他錯誤保留。 */
export function dropStaleErrors(errors: CheckErrors, verdict: Verdict): CheckErrors {
  const kept: CheckErrors = {}
  for (const field of CHECK_FIELDS) {
    if (field === 'verdict' || !errors[field]) continue
    if (errors[field] === REQUIRED_MESSAGES[field] && !isRequired(field, verdict)) continue
    kept[field] = errors[field]
  }
  return kept
}
