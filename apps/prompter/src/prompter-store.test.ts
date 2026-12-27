import type { Episode } from '@podcast-studio/contracts'
import { createDemoEpisodes, createMemoryHost } from '@podcast-studio/contracts/mock'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, test } from 'vitest'
import { usePrompterStore } from './prompter-store'

const [finished, halfway, empty] = createDemoEpisodes()

beforeEach(() => {
  setActivePinia(createPinia())
})

async function setup(episode: Episode) {
  const { api } = createMemoryHost(episode)
  const store = usePrompterStore()
  await store.enter(api)
  return { api, store, read: () => api.getEpisode() }
}

test('未開始時進入準備，其他情況進入結束', async () => {
  expect((await setup(halfway)).store.phase).toBe('ready')
  expect((await setup(finished)).store.phase).toBe('ended')
})

test('R-21 沒有稿子不能開始', async () => {
  const { store, read } = await setup(empty)
  store.start()
  expect(store.phase).toBe('ready')
  expect((await read()).steps.prompter.status).toBe('not-started')
})

test('按開始後是進行中，再次進入時顯示結束，標記還在', async () => {
  const { api, store, read } = await setup(halfway)
  store.start()
  store.mark(65)
  expect((await read()).steps.prompter.status).toBe('in-progress')
  await store.enter(api)
  expect(store.phase).toBe('ended')
  expect(store.retakes).toMatchObject([
    { sectionId: 'opening', sectionLabel: '開場', elapsedSeconds: 65 },
  ])
})

test('R-23 第一段不能再往前，最後一段不能再往後', async () => {
  const { store } = await setup(finished)
  store.start()
  store.previous()
  expect(store.index).toBe(0)
  for (let i = 1; i < store.sections.length; i += 1) expect(store.next()).toBe(true)
  expect(store.next()).toBe(false)
  expect(store.section?.label).toBe('結尾')
})

test('在準備狀態調字級會存下來，步驟仍是未開始', async () => {
  const { store, read } = await setup(halfway)
  store.changeFontSize(8)
  const { prompter, steps } = await read()
  expect(prompter.fontSize).toBe(64)
  expect(steps.prompter.status).toBe('not-started')
})

test('R-24 刪除標記不影響步驟狀態', async () => {
  const { store, read } = await setup(finished)
  store.removeRetake('demo-01-retake-1')
  const { prompter, steps } = await read()
  expect(prompter.retakes.map(({ id }) => id)).toEqual(['demo-01-retake-2'])
  expect(steps.prompter.status).toBe('done')
})

test('R-24 重新開始清掉標記並回到第一段，錄完了變成已完成', async () => {
  const { store, read } = await setup(finished)
  store.start()
  expect(store.index).toBe(0)
  let episode = await read()
  expect(episode.prompter.retakes).toEqual([])
  expect(episode.steps.prompter.status).toBe('in-progress')
  store.end()
  store.complete()
  episode = await read()
  expect(episode.steps.prompter.status).toBe('done')
})
