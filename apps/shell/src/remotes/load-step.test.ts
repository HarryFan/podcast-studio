import type { StepId } from '@podcast-studio/contracts'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createStepLoader } from './load-step'

const entries: Record<StepId, string> = {
  'fact-check': 'https://fact-check.test/remoteEntry.js',
  script: 'https://script.test/remoteEntry.js',
  prompter: 'https://prompter.test/remoteEntry.js',
}

function setup(loadRemote: (id: string) => Promise<unknown>) {
  const runtime = { registerRemotes: vi.fn(), loadRemote: vi.fn(loadRemote) }
  return { runtime, loadStep: createStepLoader({ runtime, entries, hostVersion: '1.0.0' }) }
}

const goodModule = { contractVersion: '1.0.0', routes: [] }

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('R-28、R-36 契約版本檢查', () => {
  test('版本合格就回傳路由，第二次不重新載入', async () => {
    const { runtime, loadStep } = setup(async () => goodModule)
    expect(await loadStep('fact-check')).toEqual({ status: 'ready', routes: [] })
    await loadStep('fact-check')
    expect(runtime.loadRemote).toHaveBeenCalledTimes(1)
    expect(runtime.loadRemote).toHaveBeenCalledWith('fact_check/routes')
  })

  test('版本不合時不回傳路由', async () => {
    const { loadStep } = setup(async () => ({ ...goodModule, contractVersion: '2.0.0' }))
    expect(await loadStep('script')).toEqual({ status: 'incompatible', remoteVersion: '2.0.0' })
  })

  test('沒有匯出版本時顯示未提供', async () => {
    const { loadStep } = setup(async () => ({ routes: [] }))
    expect(await loadStep('script')).toEqual({ status: 'incompatible', remoteVersion: '未提供' })
  })
})

describe('R-34 載入失敗', () => {
  test('載入出錯、拿到空的內容、沒有路由，都算失敗', async () => {
    const results = [
      async () => Promise.reject(new Error('斷線')),
      async () => null,
      async () => ({ contractVersion: '1.0.0' }),
    ]
    for (const result of results) {
      expect(await setup(result).loadStep('script')).toEqual({ status: 'failed' })
    }
  })

  const loadAfter = (ms: number) => () =>
    new Promise((resolve) => setTimeout(() => resolve(goodModule), ms))

  test('9 秒載完算成功', async () => {
    const result = setup(loadAfter(9_000)).loadStep('script')
    await vi.advanceTimersByTimeAsync(9_000)
    expect(await result).toMatchObject({ status: 'ready' })
  })

  test('超過 10 秒算失敗，晚到的結果不算數', async () => {
    const result = setup(loadAfter(12_000)).loadStep('script')
    await vi.advanceTimersByTimeAsync(12_000)
    expect(await result).toEqual({ status: 'failed' })
  })
})

test('R-35 重試時強制重新註冊，並且換一個入口網址', async () => {
  const { runtime, loadStep } = setup(async () => goodModule)
  runtime.loadRemote.mockRejectedValueOnce(new Error('還沒啟動'))
  expect(await loadStep('script')).toEqual({ status: 'failed' })
  expect(await loadStep('script')).toMatchObject({ status: 'ready' })

  const [first, second] = runtime.registerRemotes.mock.calls
  expect(first).toEqual([[{ name: 'script', entry: entries.script, type: 'module' }], { force: false }])
  expect(second![0][0].entry).toMatch(/^https:\/\/script\.test\/remoteEntry\.js\?retry=\d+$/)
  expect(second![1]).toEqual({ force: true })
})

test('還沒有設定網址的子站算載入失敗，不會送出請求', async () => {
  const runtime = { registerRemotes: vi.fn(), loadRemote: vi.fn() }
  const loadStep = createStepLoader({ runtime, entries: {} })
  expect(await loadStep('script')).toEqual({ status: 'failed' })
  expect(runtime.registerRemotes).not.toHaveBeenCalled()
})
