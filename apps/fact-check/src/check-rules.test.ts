import { describe, expect, test } from 'vitest'
import {
  dropStaleErrors,
  isSameCheck,
  toCheckInput,
  trimCheck,
  validateCheck,
  type CheckInput,
} from './check-rules'

const empty = toCheckInput(null)
const source = { sourceName: '來源', sourceUrl: 'https://example.com' }
const SOURCE_ERRORS = { sourceName: '請輸入來源名稱', sourceUrl: '請輸入來源網址' }

describe('R-12 查核結果檢核', () => {
  test.each<[string, Partial<CheckInput>]>([
    ['正確，有來源', { verdict: 'true', ...source }],
    ['錯誤，有來源', { verdict: 'false', ...source }],
    ['部分正確，有來源和說明', { verdict: 'partly-true', ...source, note: '數字不對' }],
    ['證據不足，其他留白', { verdict: 'insufficient' }],
    ['剛好到上限', { verdict: 'true', ...source, sourceName: '字'.repeat(60), note: '字'.repeat(300) }],
  ])('%s：通過', (_name, input) => {
    expect(validateCheck({ ...empty, ...input })).toEqual({})
  })

  test.each<[string, Partial<CheckInput>, object]>([
    ['沒選結果', {}, { verdict: '請選擇查核結果' }],
    ['正確但沒來源', { verdict: 'true' }, SOURCE_ERRORS],
    ['錯誤但來源只有空白', { verdict: 'false', sourceName: ' ', sourceUrl: ' ' }, SOURCE_ERRORS],
    ['部分正確但沒說明', { verdict: 'partly-true', ...source }, { note: '請說明哪裡有出入' }],
    ['來源名稱 61 字', { verdict: 'true', ...source, sourceName: '字'.repeat(61) }, { sourceName: '來源名稱最多 60 字' }],
    ['說明 301 字', { verdict: 'insufficient', note: '字'.repeat(301) }, { note: '查核說明最多 300 字' }],
    ['非必填的網址格式也要對', { verdict: 'insufficient', sourceUrl: 'ftp://example.com' }, { sourceUrl: '網址要以 http:// 或 https:// 開頭' }],
  ])('%s：顯示對應的訊息', (_name, input, errors) => {
    expect(validateCheck(trimCheck({ ...empty, ...input }))).toEqual(errors)
  })
})

test('R-13 改選後只清掉不再必填的錯誤', () => {
  const errors = validateCheck({ ...empty, verdict: 'partly-true' })
  expect(dropStaleErrors(errors, 'true')).toEqual(SOURCE_ERRORS)
  expect(dropStaleErrors(errors, 'insufficient')).toEqual({})
  expect(dropStaleErrors({ verdict: '請選擇查核結果' }, 'true')).toEqual({})

  const tooLong = { note: '查核說明最多 300 字' }
  expect(dropStaleErrors(tooLong, 'insufficient')).toEqual(tooLong)
})

test('只差頭尾空白不算有改', () => {
  expect(isSameCheck(empty, { ...empty, note: ' ' })).toBe(true)
  expect(isSameCheck(empty, { ...empty, verdict: 'true' })).toBe(false)
})
