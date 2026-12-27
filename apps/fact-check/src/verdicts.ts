import type { Verdict } from '@podcast-studio/contracts'

interface VerdictOption {
  value: Verdict
  label: string
  tagType: 'success' | 'warning' | 'danger' | 'info'
}

export const VERDICTS: readonly VerdictOption[] = [
  { value: 'true', label: '正確', tagType: 'success' },
  { value: 'partly-true', label: '部分正確', tagType: 'warning' },
  { value: 'false', label: '錯誤', tagType: 'danger' },
  { value: 'insufficient', label: '證據不足', tagType: 'info' },
]

export function getVerdict(value: Verdict): VerdictOption {
  return VERDICTS.find((option) => option.value === value)!
}
