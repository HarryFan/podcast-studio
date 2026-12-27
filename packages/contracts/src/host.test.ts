import { describe, expect, test, vi } from 'vitest'
import { reactive } from 'vue'
import { createEpisodeApi, SCRIPT_REMINDER } from './host'
import { createDemoEpisodes, createMemoryHost } from './mock'
import type { Episode, FactCheckResult, StepReport } from './types'

const done: StepReport = { status: 'done', reminder: null }
const inProgress: StepReport = { status: 'in-progress', reminder: '還沒完成' }
const notStarted: StepReport = { status: 'not-started', reminder: '還沒開始' }

const [finished, halfway, empty] = createDemoEpisodes()

function setup(initial: Episode = finished) {
  const { api } = createMemoryHost(initial)
  const statuses = async () => {
    const { steps } = await api.getEpisode()
    return [steps['fact-check'].status, steps.script.status, steps.prompter.status]
  }
  return { api, statuses }
}

describe('R-04 前面的內容改了，後面已完成的步驟要退回', () => {
  test('刪除新聞：口播稿和提詞機都退回，並標記要重新確認', async () => {
    const { api } = setup()
    await api.removeNews('demo-01-news-1', done)
    const { steps } = await api.getEpisode()
    expect(steps['fact-check']).toEqual({ ...done, needsReconfirm: false })
    expect(steps.script).toMatchObject({ status: 'in-progress', needsReconfirm: true })
    expect(steps.prompter).toMatchObject({ status: 'in-progress', needsReconfirm: true })
  })

  test('新增新聞、改標題、確認不同的查核結果，都算內容有變', async () => {
    const { title, claim, newsUrl, factCheck } = finished.news[0]!
    const changes = [
      (api: ReturnType<typeof setup>['api']) =>
        api.addNews({ title: '新的', claim: '說法', newsUrl: '' }, inProgress),
      (api: ReturnType<typeof setup>['api']) =>
        api.updateNews('demo-01-news-1', { title: `${title}！`, claim, newsUrl }, done),
      (api: ReturnType<typeof setup>['api']) =>
        api.saveFactCheck('demo-01-news-1', { ...factCheck!, verdict: 'false' }, done),
    ]
    for (const change of changes) {
      const { api, statuses } = setup()
      await change(api)
      expect((await statuses()).slice(1)).toEqual(['in-progress', 'in-progress'])
    }
  })

  test('存成一樣的內容不退回，頭尾空白不算不同', async () => {
    const { api, statuses } = setup()
    const { title, claim, newsUrl, factCheck } = finished.news[0]!
    await api.updateNews('demo-01-news-1', { title: ` ${title} `, claim: `${claim}\n`, newsUrl }, done)
    await api.saveFactCheck('demo-01-news-1', { ...factCheck!, note: '  ' }, done)
    await api.saveScript(finished.script, done)
    expect(await statuses()).toEqual(['done', 'done', 'done'])
  })

  test('改稿子只影響提詞機，不影響事實查核', async () => {
    const { api, statuses } = setup()
    await api.saveScript({ ...finished.script, opening: '換一個開場' }, inProgress)
    expect(await statuses()).toEqual(['done', 'in-progress', 'in-progress'])
  })

  test('還沒完成的步驟不受影響', async () => {
    const { api } = setup(halfway)
    await api.removeNews('demo-02-news-1', inProgress)
    const { steps } = await api.getEpisode()
    expect(steps.script).toEqual(halfway.steps.script)
    expect(steps.prompter).toEqual(halfway.steps.prompter)
  })

  test('被退回後只改稿子，提醒還在；重新定稿才消失，提詞機仍是進行中', async () => {
    const { api } = setup()
    await api.removeNews('demo-01-news-1', done)
    const { script } = await api.getEpisode()
    await api.saveScript({ ...script, opening: '改過的開場' }, inProgress)
    expect((await api.getEpisode()).steps.script.needsReconfirm).toBe(true)

    await api.saveScript({ ...script, opening: '改過的開場' }, done)
    const { steps } = await api.getEpisode()
    expect(steps.script).toEqual({ ...done, needsReconfirm: false })
    expect(steps.prompter).toMatchObject({ status: 'in-progress', needsReconfirm: true })
  })

  test('刪除新聞後稿子全部空白，口播稿是未開始，不用重新確認', async () => {
    const { api } = setup()
    await api.saveScript(
      { opening: ' ', bodies: { 'demo-01-news-1': '只有這段' }, closing: '' },
      done,
    )
    await api.removeNews('demo-01-news-1', done)
    expect((await api.getEpisode()).steps.script).toEqual({
      status: 'not-started',
      reminder: SCRIPT_REMINDER,
      needsReconfirm: false,
    })
  })

  test('被退回後自己清空稿子，也不用重新確認', async () => {
    const { api } = setup()
    await api.removeNews('demo-01-news-1', done)
    await api.saveScript({ opening: '', bodies: {}, closing: '' }, notStarted)
    expect((await api.getEpisode()).steps.script.needsReconfirm).toBe(false)
  })
})

describe('新聞和查核結果', () => {
  test('新增的新聞排在最後，未查核，文字去掉頭尾空白', async () => {
    const { api } = setup(empty)
    await api.addNews({ title: '第一則', claim: '說法', newsUrl: '' }, inProgress)
    const { news, persisted } = await api.addNews(
      { title: ' 第二則 ', claim: ' 說法 ', newsUrl: ' https://example.com ' },
      inProgress,
    )
    const episode = await api.getEpisode()
    expect(persisted).toBe(true)
    expect(episode.news).toHaveLength(2)
    expect(episode.news[1]).toEqual(news)
    expect(news).toMatchObject({
      title: '第二則',
      claim: '說法',
      newsUrl: 'https://example.com',
      factCheck: null,
    })
  })

  test('改說法會清掉查核結果，只改標題和連結不會', async () => {
    const { api } = setup()
    const { claim, factCheck } = finished.news[0]!
    await api.updateNews('demo-01-news-1', { title: '新標題', claim, newsUrl: '' }, done)
    expect((await api.getEpisode()).news[0]!.factCheck).toEqual(factCheck)
    await api.updateNews('demo-01-news-1', { title: '新標題', claim: '新說法', newsUrl: '' }, inProgress)
    expect((await api.getEpisode()).news[0]!.factCheck).toBeNull()
  })

  test('刪除新聞只刪掉它自己的稿子段落', async () => {
    const { api } = setup()
    await api.removeNews('demo-01-news-2', done)
    const { news, script } = await api.getEpisode()
    expect(news.map(({ id }) => id)).toEqual(['demo-01-news-1', 'demo-01-news-3'])
    const { 'demo-01-news-2': _removed, ...rest } = finished.script.bodies
    expect(script).toEqual({ ...finished.script, bodies: rest })
  })

  test('新聞不存在時失敗，資料不變', async () => {
    const { api } = setup()
    const result: FactCheckResult = { verdict: 'true', sourceName: '', sourceUrl: '', note: '' }
    await expect(api.removeNews('沒有這則', done)).rejects.toThrow('找不到新聞')
    await expect(api.saveFactCheck('沒有這則', result, done)).rejects.toThrow('找不到新聞')
    expect(await api.getEpisode()).toEqual(finished)
  })
})

describe('資料界線', () => {
  test('改動讀出來的資料，不影響存著的資料', async () => {
    const { api } = setup()
    const episode = await api.getEpisode()
    episode.news[0]!.title = '偷改'
    episode.steps.script.status = 'not-started'
    expect(await api.getEpisode()).toEqual(finished)
  })

  test('可以直接傳 Vue 的 reactive 物件，存完再改也不影響', async () => {
    const { api } = setup()
    const script = reactive(structuredClone(finished.script))
    const prompter = reactive({ fontSize: 64, retakes: structuredClone(finished.prompter.retakes) })
    script.opening = '新的開場'
    await api.saveScript(script, reactive({ ...inProgress }))
    await api.savePrompter(prompter, reactive({ ...inProgress }))
    script.bodies['demo-01-news-1'] = '存完才改'
    prompter.retakes[0]!.elapsedSeconds = 999
    const saved = await api.getEpisode()
    expect(saved.script).toEqual({ ...finished.script, opening: '新的開場' })
    expect(saved.prompter).toEqual({ fontSize: 64, retakes: finished.prompter.retakes })
  })

  test('呼叫當下就寫入，內容和狀態在同一次；沒存下來時回報 persisted: false', async () => {
    const write = vi.fn((_next: Episode) => false)
    const api = createEpisodeApi({ read: () => finished, write })
    const pending = api.saveScript({ ...finished.script, opening: '關分頁前' }, inProgress)
    expect(write).toHaveBeenCalledTimes(1)
    expect(write.mock.calls[0]![0]).toMatchObject({
      script: { opening: '關分頁前' },
      steps: { script: { status: 'in-progress' } },
    })
    expect(await pending).toEqual({ persisted: false })
  })
})
