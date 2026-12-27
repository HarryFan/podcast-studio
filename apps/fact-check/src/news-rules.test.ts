import type { NewsInput } from '@podcast-studio/contracts'
import { createDemoEpisodes } from '@podcast-studio/contracts/mock'
import { describe, expect, test } from 'vitest'
import { createReport, isSameNews, trimNews, validateNews } from './news-rules'

const valid: NewsInput = { title: '標題', claim: '說法', newsUrl: '' }
const url = (length: number) => 'https://example.com/'.padEnd(length, 'a')

describe('R-06 新聞欄位檢核', () => {
  test.each<[string, Partial<NewsInput>]>([
    ['標題 60 字、說法 300 字', { title: '字'.repeat(60), claim: '字'.repeat(300) }],
    ['60 個表情符號', { title: '🎧'.repeat(60) }],
    ['http 連結', { newsUrl: 'http://example.com' }],
    ['500 個字元的連結', { newsUrl: url(500) }],
  ])('%s：通過', (_name, change) => {
    expect(validateNews({ ...valid, ...change })).toEqual({})
  })

  test.each<[Partial<NewsInput>, object]>([
    [{ title: '   ' }, { title: '請輸入新聞標題' }],
    [{ title: '字'.repeat(61) }, { title: '新聞標題最多 60 字' }],
    [{ claim: '\n' }, { claim: '請輸入要查核的說法' }],
    [{ claim: '字'.repeat(301) }, { claim: '要查核的說法最多 300 字' }],
    [{ newsUrl: 'ftp://example.com' }, { newsUrl: '網址要以 http:// 或 https:// 開頭' }],
    [{ newsUrl: 'javascript:alert(1)' }, { newsUrl: '網址要以 http:// 或 https:// 開頭' }],
    [{ newsUrl: 'https://' }, { newsUrl: '網址要以 http:// 或 https:// 開頭' }],
    [{ newsUrl: url(501) }, { newsUrl: '網址最多 500 個字元' }],
  ])('%o：顯示對應的訊息', (change, errors) => {
    expect(validateNews(trimNews({ ...valid, ...change }))).toEqual(errors)
  })
})

test('只差頭尾空白不算有改', () => {
  expect(isSameNews(valid, { ...valid, title: ' 標題 ' })).toBe(true)
  expect(isSameNews(valid, { ...valid, claim: '新說法' })).toBe(false)
})

test('R-15 步驟狀態，跟示範資料裡寫的一致', () => {
  for (const { news, steps } of createDemoEpisodes()) {
    const { status, reminder } = steps['fact-check']
    expect(createReport(news)).toEqual({ status, reminder })
  }
})
