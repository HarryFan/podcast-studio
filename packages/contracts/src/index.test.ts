import { expect, test } from 'vitest'
import { CONTRACT_VERSION } from './index'

test('契約版本從 1.0.0 開始', () => {
  expect(CONTRACT_VERSION).toBe('1.0.0')
})
