import { createDemoEpisodes } from '@podcast-studio/contracts/mock'
import { expect, test } from 'vitest'
import { getCommand } from './key-commands'
import { clampFontSize, estimateSeconds, formatTime, getSections } from './prompter-rules'

const [finished, halfway, empty] = createDemoEpisodes()

test('段落照順序排，只有空白的跳過', () => {
  expect(getSections(finished).map(({ label }) => label)).toEqual([
    '開場',
    ...finished.news.map(({ title }) => title),
    '結尾',
  ])
  expect(getSections(halfway).map(({ id }) => id)).toEqual(['opening'])
  expect(getSections({ ...empty, script: { ...empty.script, closing: ' \n　' } })).toEqual([])
})

test('預估長度不算空白，無條件進位到秒', () => {
  const estimate = (text: string) => estimateSeconds([{ text }])
  expect(estimate('字'.repeat(200))).toBe(60)
  expect(estimate('字'.repeat(201))).toBe(61)
  expect(estimate(' 字\n'.repeat(10))).toBe(3)
  expect(estimate('🎧'.repeat(10))).toBe(3)
})

test('時間格式', () => {
  expect([0, 5, 65, 4503].map(formatTime)).toEqual(['0:00', '0:05', '1:05', '75:03'])
})

test('字級限制在 32 到 96', () => {
  expect([24, 32, 96, 104].map(clampFontSize)).toEqual([32, 32, 96, 96])
})

const press = (key: string, options = {}) =>
  getCommand({ key, code: '', ctrlKey: false, metaKey: false, altKey: false, repeat: false, ...options })

test.each([
  ['ArrowRight', 'next'],
  [' ', 'next'],
  ['PageDown', 'next'],
  ['ArrowLeft', 'previous'],
  ['PageUp', 'previous'],
  ['ArrowUp', 'scroll-up'],
  ['ArrowDown', 'scroll-down'],
  ['+', 'larger'],
  ['=', 'larger'],
  ['-', 'smaller'],
  ['r', 'mark'],
  ['R', 'mark'],
  ['a', null],
  ['Escape', null],
])('R-23 按 %s 是 %s', (key, command) => {
  expect(press(key)).toBe(command)
})

test('R-23 按住 Ctrl、Cmd 或 Alt 不處理，長按 R 只算一次', () => {
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) {
    expect(press('r', { [modifier]: true })).toBeNull()
  }
  expect(press('r', { repeat: true })).toBeNull()
  expect(press('ArrowDown', { repeat: true })).toBe('scroll-down')
})

test('R-23 開著注音輸入法也能用，其他鍵盤配置不會誤判', () => {
  expect(press('ㄐ', { code: 'KeyR' })).toBe('mark')
  expect(press('Process', { code: 'Minus' })).toBe('smaller')
  expect(press('p', { code: 'KeyR' })).toBeNull()
})
