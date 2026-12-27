import type { NewsItem } from '@podcast-studio/contracts'
import { createDemoEpisodes } from '@podcast-studio/contracts/mock'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { toCheckInput, validateCheck } from './check-rules'
import { createMockChecker } from './mock-checker'

const news = createDemoEpisodes().flatMap((episode) => episode.news)
const find = (id: string) => news.find((item) => item.id === id)!

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

async function run(check: ReturnType<typeof createMockChecker>, item: NewsItem) {
  const outcome = check(item)
  await vi.advanceTimersByTimeAsync(1000)
  return outcome
}

test.each([
  ['demo-01-news-1', 'true'],
  ['demo-01-news-2', 'partly-true'],
  ['demo-01-news-3', 'insufficient'],
  ['demo-02-news-1', 'true'],
  ['demo-02-news-2', 'false'],
])('R-10 %s 建議 %s，而且可以直接確認', async (id, verdict) => {
  const outcome = await run(createMockChecker(), find(id))
  if (outcome.type !== 'suggested') throw new Error(outcome.type)
  expect(outcome.result.verdict).toBe(verdict)
  expect(validateCheck(toCheckInput(outcome.result))).toEqual({})
})

test('R-10 等 1 秒才有結果', async () => {
  const done = vi.fn()
  void createMockChecker()(find('demo-02-news-2')).then(done)
  await vi.advanceTimersByTimeAsync(999)
  expect(done).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(done).toHaveBeenCalled()
})

test('R-11 示範 02 第三則第一次失敗，之後成功；重新進入後再失敗一次', async () => {
  const item = find('demo-02-news-3')
  const check = createMockChecker()
  expect(await run(check, item)).toEqual({ type: 'failed' })
  expect(await run(check, item)).toMatchObject({ result: { verdict: 'partly-true' } })
  expect(await run(createMockChecker(), item)).toEqual({ type: 'failed' })
})

test('R-11 自己新增的，以及說法改過的，都查無資料', async () => {
  const check = createMockChecker()
  const item = find('demo-02-news-2')
  expect(await run(check, { ...item, id: 'new' })).toEqual({ type: 'not-found' })
  expect(await run(check, { ...item, claim: '改過的說法' })).toEqual({ type: 'not-found' })
})
