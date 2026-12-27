import { expect, test } from 'vitest'
import { isScriptBlank, STEP_ORDER } from '../host'
import type { StepStatus } from '../types'
import { createDemoEpisodes, createMemoryHost } from './index'

const episodes = createDemoEpisodes()

test('三集示範停在規格寫的進度', () => {
  const statuses = episodes.map(({ steps }) => STEP_ORDER.map((step) => steps[step].status))
  expect(statuses).toEqual<StepStatus[][]>([
    ['done', 'done', 'done'],
    ['in-progress', 'in-progress', 'not-started'],
    ['not-started', 'not-started', 'not-started'],
  ])
})

test('狀態和內容對得起來', () => {
  for (const { news, script, steps } of episodes) {
    const unchecked = news.filter(({ factCheck }) => !factCheck).length
    const expected = news.length === 0 ? 'not-started' : unchecked === 0 ? 'done' : 'in-progress'
    expect(steps['fact-check'].status).toBe(expected)
    expect(steps.script.status === 'not-started').toBe(isScriptBlank(script))
  }
  expect(episodes[1].steps['fact-check'].reminder).toBe('事實查核還有 2 則沒查完。')
  expect(episodes[0].prompter.retakes).toHaveLength(2)
})

test('示範資料符合欄位限制，網址只用 example.com', () => {
  const length = (text: string) => Array.from(text).length
  for (const { news, script } of episodes) {
    for (const { title, claim, newsUrl, factCheck } of news) {
      expect(length(title)).toBeLessThanOrEqual(60)
      expect(length(claim)).toBeLessThanOrEqual(300)
      for (const url of [newsUrl, factCheck?.sourceUrl ?? '']) {
        if (url) expect(new URL(url).hostname).toBe('example.com')
      }
      if (factCheck && factCheck.verdict !== 'insufficient') {
        expect(factCheck.sourceName).not.toBe('')
        expect(factCheck.sourceUrl).not.toBe('')
      }
      if (factCheck?.verdict === 'partly-true') expect(factCheck.note).not.toBe('')
    }
    const newsIds = news.map(({ id }) => id)
    expect(newsIds).toEqual(expect.arrayContaining(Object.keys(script.bodies)))
  }
})

test('改了 mock 主站的資料，重新建立後會還原', async () => {
  const initial = createDemoEpisodes()[1]
  const { api } = createMemoryHost(initial)
  await api.removeNews('demo-02-news-1', { status: 'in-progress', reminder: null })
  expect((await api.getEpisode()).news).toHaveLength(2)
  expect(initial).toEqual(createDemoEpisodes()[1])
})
