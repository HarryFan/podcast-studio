import { describe, expect, test } from 'vitest'
import { CONTRACT_VERSION, HOST_CONTEXT_KEY, isContractCompatible } from './index'

describe('R-29 契約版本判斷', () => {
  test('目前的契約版本是 1.0.0，而且跟自己相容', () => {
    expect(CONTRACT_VERSION).toBe('1.0.0')
    expect(isContractCompatible(CONTRACT_VERSION, CONTRACT_VERSION)).toBe(true)
  })

  test.each(['1.0.0', '1.1.0', '1.1.5'])('主站 1.1.0 接受子站 %s', (remote) => {
    expect(isContractCompatible('1.1.0', remote)).toBe(true)
  })

  test.each(['1.2.0', '2.0.0', '0.9.0', 'abc', '1.0', '1.0.0-beta', '', undefined, null, 1])(
    '主站 1.1.0 不接受子站 %s',
    (remote) => {
      expect(isContractCompatible('1.1.0', remote)).toBe(false)
    },
  )

  test('次版號用數字比較，不是用字串', () => {
    expect(isContractCompatible('1.10.0', '1.9.0')).toBe(true)
    expect(isContractCompatible('1.9.0', '1.10.0')).toBe(false)
  })
})

test('R-30 注入用的 key 在不同份程式裡是同一個', () => {
  expect(HOST_CONTEXT_KEY).toBe(Symbol.for('podcast-studio:host-context'))
})
