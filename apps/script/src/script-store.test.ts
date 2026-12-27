import type { Episode, EpisodeApi } from '@podcast-studio/contracts'
import { createDemoEpisodes, createMemoryHost } from '@podcast-studio/contracts/mock'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useScriptStore } from './script-store'

const [finished, halfway, empty] = createDemoEpisodes()

beforeEach(() => {
  setActivePinia(createPinia())
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

async function setup(episode: Episode) {
  const { api } = createMemoryHost(episode)
  const save = vi.spyOn(api, 'saveScript')
  const store = useScriptStore()
  await store.enter(api)
  const steps = async () => (await api.getEpisode()).steps
  return { api, save, store, steps }
}

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)

describe('R-16 自動儲存', () => {
  test('停止輸入 1 秒才存，連續輸入只存一次', async () => {
    const { api, save, store } = await setup(empty)
    store.edit('opening', '大')
    await wait(999)
    store.edit('opening', '大家好')
    await wait(999)
    expect(save).not.toHaveBeenCalled()
    expect(store.saveState).toBe('saving')
    await wait(1)
    expect(save).toHaveBeenCalledTimes(1)
    expect(store.saveState).toBe('saved')
    expect((await api.getEpisode()).script.opening).toBe('大家好')
  })

  test('不到 1 秒就離開也會存，之後不再重複存', async () => {
    const { api, save, store } = await setup(empty)
    store.edit('closing', '再見')
    store.leave()
    expect(save).toHaveBeenCalledTimes(1)
    await wait(2000)
    expect(save).toHaveBeenCalledTimes(1)
    expect((await api.getEpisode()).script.closing).toBe('再見')
  })

  test('沒有改，或改了又改回來，都不存', async () => {
    const { save, store } = await setup(finished)
    store.edit('opening', '改')
    store.edit('opening', finished.script.opening)
    await wait(1000)
    store.leave()
    expect(save).not.toHaveBeenCalled()
  })

  test('直接換到另一集，上一集的結果不會影響新的畫面', async () => {
    const first = await setup(empty)
    first.store.edit('opening', '第一集')
    await first.store.enter(createMemoryHost(halfway).api)
    expect((await first.api.getEpisode()).script.opening).toBe('第一集')
    expect(first.store.script.opening).toBe(halfway.script.opening)
    expect(first.store.saveState).toBe('idle')
  })
})

test('R-39 沒有真的存下來時，不顯示已儲存', async () => {
  const { save, store } = await setup(empty)
  save.mockResolvedValue({ persisted: false } satisfies Awaited<ReturnType<EpisodeApi['saveScript']>>)
  store.edit('opening', '大家好')
  await wait(1000)
  expect(store.saveState).toBe('idle')
})

describe('R-19 定稿', () => {
  test('只寫開場就能定稿，不用等自動儲存', async () => {
    const { api, save, store, steps } = await setup(halfway)
    store.edit('opening', '新的開場')
    await Promise.all([store.finalize(), store.finalize()])
    await wait(2000)
    expect(save).toHaveBeenCalledTimes(1)
    expect((await api.getEpisode()).script.opening).toBe('新的開場')
    expect((await steps()).script).toEqual({ status: 'done', reminder: null, needsReconfirm: false })
  })

  test('只有空白字元時擋下，狀態是未開始；再輸入就清掉錯誤', async () => {
    const { store, steps } = await setup(halfway)
    store.edit('opening', ' \n')
    await store.finalize()
    expect(store.blankError).toBe(true)
    expect((await steps()).script.status).toBe('not-started')
    store.edit('opening', '有了')
    expect(store.blankError).toBe(false)
  })
})

describe('R-20 定稿後修改', () => {
  test('退回進行中並提醒，重新定稿後消失', async () => {
    const { store, steps } = await setup(finished)
    store.edit({ newsId: 'demo-01-news-1' }, '改過')
    await wait(1000)
    expect(store.needsFinalizeAgain).toBe(true)
    expect((await steps()).script.status).toBe('in-progress')
    expect((await steps()).prompter.needsReconfirm).toBe(true)
    store.edit('closing', '再改')
    await wait(1000)
    expect(store.needsFinalizeAgain).toBe(true)
    await store.finalize()
    expect(store.needsFinalizeAgain).toBe(false)
  })

  test('離開再回來不顯示，仍是進行中', async () => {
    const { api, store, steps } = await setup(finished)
    store.edit('opening', '改過')
    store.leave()
    await store.enter(api)
    expect(store.needsFinalizeAgain).toBe(false)
    expect((await steps()).script.status).toBe('in-progress')
  })

  test('全部清空是未開始，不顯示提醒', async () => {
    const { store, steps } = await setup(finished)
    store.edit('opening', '')
    store.edit('closing', '')
    for (const { id } of store.news) store.edit({ newsId: id }, '')
    await wait(1000)
    expect(store.needsFinalizeAgain).toBe(false)
    expect((await steps()).script.status).toBe('not-started')
  })
})
