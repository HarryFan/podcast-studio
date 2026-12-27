import { expect, test } from 'vitest'
import { formatCount, limitText } from './script-rules'

test('R-17 超過 3,000 字只留前面，空白也算', () => {
  expect(limitText('字'.repeat(2999) + ' ')).toHaveLength(3000)
  expect(limitText('字'.repeat(2990) + '1234567890abcdefghij')).toBe('字'.repeat(2990) + '1234567890')
})

test('R-17 表情符號算一個字，不會被切成一半', () => {
  expect(limitText('🎧'.repeat(3000))).toBe('🎧'.repeat(3000))
  expect(limitText('🎧'.repeat(3001))).toBe('🎧'.repeat(3000))
})

test('計數有千分位', () => {
  expect(formatCount('')).toBe('0／3,000')
  expect(formatCount('🎧'.repeat(3000))).toBe('3,000／3,000')
})
