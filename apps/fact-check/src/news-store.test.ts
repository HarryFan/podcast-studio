import { createDemoEpisodes, createMemoryHost } from '@podcast-studio/contracts/mock'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, test } from 'vitest'
import { useNewsStore } from './news-store'

const [finished, halfway, empty] = createDemoEpisodes()

beforeEach(() => {
  setActivePinia(createPinia())
})

async function setup(episode = finished) {
  const { api } = createMemoryHost(episode)
  const store = useNewsStore()
  await store.load(api)
  const step = async () => (await api.getEpisode()).steps['fact-check']
  return { api, store, step }
}

test('R-15 新增後是進行中，刪光後是未開始', async () => {
  const { api, store, step } = await setup()
  await store.add(api, { title: '新的', claim: '說法', newsUrl: '' })
  expect(store.news.at(-1)).toMatchObject({ title: '新的', factCheck: null })
  expect(await step()).toMatchObject({ status: 'in-progress', reminder: '事實查核還有 1 則沒查完。' })
  for (const { id } of [...store.news]) await store.remove(api, id)
  expect(store.news).toEqual([])
  expect((await step()).status).toBe('not-started')
})

test('改說法會變成未查核，只改標題不會', async () => {
  const { api, store, step } = await setup()
  const { id, claim } = store.news[0]!
  await store.update(api, id, { title: '新標題', claim, newsUrl: '' })
  expect(store.news[0]!.factCheck).not.toBeNull()
  expect((await step()).status).toBe('done')
  await store.update(api, id, { title: '新標題', claim: '新說法', newsUrl: '' })
  expect(store.news[0]!.factCheck).toBeNull()
  expect((await step()).status).toBe('in-progress')
})

test('刪掉最後一則沒查的新聞，就變成已完成', async () => {
  const { api, store, step } = await setup(halfway)
  await store.remove(api, 'demo-02-news-2')
  await store.remove(api, 'demo-02-news-3')
  expect((await step()).status).toBe('done')
})

test('R-15 剩下兩則都確認後，變成已完成', async () => {
  const { api, store, step } = await setup(halfway)
  const result = { verdict: 'insufficient', sourceName: '', sourceUrl: '', note: '' } as const
  await store.confirmCheck(api, 'demo-02-news-2', result)
  expect(store.news[1]!.factCheck).toEqual(result)
  expect(await step()).toMatchObject({ status: 'in-progress', reminder: '事實查核還有 1 則沒查完。' })
  await store.confirmCheck(api, 'demo-02-news-3', result)
  expect(await step()).toMatchObject({ status: 'done', reminder: null })
})

test('換一集時不會先看到上一集的新聞', async () => {
  const { store } = await setup()
  const loading = store.load(createMemoryHost(empty).api)
  expect(store.news).toEqual([])
  expect(store.loaded).toBe(false)
  await loading
  expect(store.loaded).toBe(true)
})
