import type { StepReport } from '@podcast-studio/contracts'
import { createDemoEpisodes } from '@podcast-studio/contracts/mock'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createEpisodeRepository, STORAGE_KEY } from './episode-repository'
import { serializeEpisodes } from './parse-episodes'

const done: StepReport = { status: 'done', reminder: null }
const inProgress: StepReport = { status: 'in-progress', reminder: null }
const demo = createDemoEpisodes()

function createFakeStorage(initial?: string) {
  const values = new Map<string, string>()
  if (initial !== undefined) values.set(STORAGE_KEY, initial)
  const storage = {
    full: false,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => {
      if (storage.full) throw new Error('QuotaExceededError')
      values.set(key, value)
    }),
  }
  return storage
}

const open = (storage: ReturnType<typeof createFakeStorage>) => createEpisodeRepository(() => storage)

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('讀寫', () => {
  test('第一次打開就寫入示範資料，不算錯誤', () => {
    const storage = createFakeStorage()
    const repository = open(storage)
    expect(repository.episodes.value).toEqual(demo)
    expect(repository.unreadable.value).toBe(false)
    expect(storage.getItem(STORAGE_KEY)).toBe(serializeEpisodes(demo))
  })

  test('修改後重新打開還在，其他集不變；讀取時不會多寫一次', async () => {
    const storage = createFakeStorage()
    const api = open(storage).getApi('demo-03')!
    const { news, persisted } = await api.addNews({ title: '標題', claim: '說法', newsUrl: '' }, inProgress)
    expect(persisted).toBe(true)

    storage.setItem.mockClear()
    const reopened = open(storage)
    expect(reopened.find('demo-03')!.news).toEqual([news])
    expect(reopened.find('demo-01')).toEqual(demo[0])
    expect(storage.setItem).not.toHaveBeenCalled()
  })

  test('呼叫當下就寫入，不用等 Promise', () => {
    const storage = createFakeStorage()
    const repository = open(storage)
    const script = { ...demo[1].script, opening: '關分頁前' }
    void repository.getApi('demo-02')!.saveScript(script, inProgress)
    expect(storage.getItem(STORAGE_KEY)).toContain('關分頁前')
  })

  test('R-04 步驟退回也會存下來', async () => {
    const storage = createFakeStorage()
    await open(storage).getApi('demo-01')!.removeNews('demo-01-news-1', done)
    const { steps } = open(storage).find('demo-01')!
    expect(steps.script).toMatchObject({ status: 'in-progress', needsReconfirm: true })
    expect(steps.prompter).toMatchObject({ status: 'in-progress', needsReconfirm: true })
  })

  test('沒有這一集就沒有存取介面', () => {
    expect(open(createFakeStorage()).getApi('999')).toBeUndefined()
  })
})

describe('R-39 儲存失敗', () => {
  test('新資料留在記憶體，重試成功後全部存進去', async () => {
    const storage = createFakeStorage()
    const repository = open(storage)
    storage.full = true
    const first = await repository
      .getApi('demo-02')!
      .saveScript({ ...demo[1].script, opening: '第一次' }, inProgress)
    await repository.getApi('demo-03')!.addNews({ title: '新的', claim: '說法', newsUrl: '' }, inProgress)
    expect(first).toEqual({ persisted: false })
    expect(repository.saveFailed.value).toBe(true)
    expect((await repository.getApi('demo-02')!.getEpisode()).script.opening).toBe('第一次')
    expect(open(storage).find('demo-02')).toEqual(demo[1])

    expect(repository.retrySave()).toBe(false)
    expect(repository.saveFailed.value).toBe(true)

    storage.full = false
    expect(repository.retrySave()).toBe(true)
    expect(repository.saveFailed.value).toBe(false)
    expect(open(storage).find('demo-02')!.script.opening).toBe('第一次')
    expect(open(storage).find('demo-03')!.news).toHaveLength(1)
  })

  test('第一次打開和還原時寫不進去，也會回報，但示範資料照常能用', () => {
    const storage = createFakeStorage()
    storage.full = true
    const repository = open(storage)
    expect(repository.saveFailed.value).toBe(true)
    expect(repository.episodes.value).toEqual(demo)
    repository.restore()
    expect(repository.saveFailed.value).toBe(true)
  })

  test('瀏覽器完全不給用儲存空間時，也能打開', () => {
    const repository = createEpisodeRepository(() => {
      throw new Error('SecurityError')
    })
    expect(repository.episodes.value).toEqual(demo)
    expect(repository.unreadable.value).toBe(false)
    expect(repository.saveFailed.value).toBe(true)
  })
})

describe('R-40 資料讀不出來', () => {
  const saved = (change: (data: any) => void) => {
    const data = JSON.parse(serializeEpisodes(demo))
    change(data)
    return JSON.stringify(data)
  }

  test.each([
    ['不是 JSON', '{壞掉'],
    ['空字串', ''],
    ['null', 'null'],
    ['格式版本是 999', saved((data) => (data.schemaVersion = 999))],
    ['沒有格式版本', saved((data) => delete data.schemaVersion)],
    ['沒有集數', saved((data) => delete data.episodes)],
    ['少一集', saved((data) => data.episodes.pop())],
    ['新聞缺說法', saved((data) => delete data.episodes[0].news[0].claim)],
    ['不認得的查核結果', saved((data) => (data.episodes[0].news[0].factCheck.verdict = 'maybe'))],
    ['稿子段落不是文字', saved((data) => (data.episodes[0].script.bodies['demo-01-news-1'] = 1))],
    ['缺重錄標記', saved((data) => delete data.episodes[0].prompter.retakes)],
    ['缺一個步驟', saved((data) => delete data.episodes[0].steps.prompter)],
  ])('%s：不動原本的資料，還原後才能用', (_name, raw) => {
    const storage = createFakeStorage(raw)
    const repository = open(storage)
    expect(repository.unreadable.value).toBe(true)
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
    expect(storage.setItem).not.toHaveBeenCalled()

    repository.restore()
    expect(repository.unreadable.value).toBe(false)
    expect(repository.episodes.value).toEqual(demo)
    expect(open(storage).unreadable.value).toBe(false)
  })
})

test('R-05 還原後回到最初的內容，再改也不影響下一次還原', async () => {
  const repository = open(createFakeStorage())
  const api = repository.getApi('demo-03')!
  for (let round = 0; round < 2; round++) {
    await api.addNews({ title: '標題', claim: '說法', newsUrl: '' }, inProgress)
    expect(repository.find('demo-03')!.news).toHaveLength(1)
    repository.restore()
    expect(repository.episodes.value).toEqual(demo)
  }
})
