import { createEpisodeApi } from '@podcast-studio/contracts/host'
import { createDemoEpisodes } from '@podcast-studio/contracts/mock'
import { describe, expect, test } from 'vitest'
import { getEntryStep, getReminders } from './steps'

const [finished, halfway, empty] = createDemoEpisodes()
const SCRIPT_REMINDER = '口播稿還沒定稿，內容可能會再修改。'

test('R-01 進到第一個沒完成的步驟，都完成就到提詞機', () => {
  expect(getEntryStep(finished.steps)).toBe('prompter')
  expect(getEntryStep(halfway.steps)).toBe('fact-check')
  expect(getEntryStep(empty.steps)).toBe('fact-check')
  expect(getEntryStep({ ...halfway.steps, 'fact-check': finished.steps['fact-check'] })).toBe('script')
})

describe('R-03 未完成提醒', () => {
  test('依步驟順序列出前面沒完成的步驟', () => {
    expect(getReminders(halfway.steps, 'prompter')).toEqual([
      '事實查核還有 2 則沒查完。',
      SCRIPT_REMINDER,
    ])
    expect(getReminders(empty.steps, 'script')).toEqual(['這一集還沒有新聞，請先到事實查核新增。'])
  })

  test('前面都完成就沒有提醒，也不提醒目前這一步', () => {
    expect(getReminders(finished.steps, 'prompter')).toEqual([])
    expect(getReminders(halfway.steps, 'fact-check')).toEqual([])
  })
})

describe('R-04 重新確認的提醒', () => {
  async function removeOneNews() {
    let current = structuredClone(finished)
    const api = createEpisodeApi({
      read: () => current,
      write(next) {
        current = next
        return true
      },
    })
    await api.removeNews('demo-01-news-1', { status: 'done', reminder: null })
    return { api, steps: () => current.steps }
  }

  test('顯示在被退回的步驟和它後面的步驟', async () => {
    const { steps } = await removeOneNews()
    expect(getReminders(steps(), 'fact-check')).toEqual([])
    expect(getReminders(steps(), 'script')).toEqual(['前面的內容改過了，請重新確認口播稿。'])
    expect(getReminders(steps(), 'prompter')).toEqual([
      '前面的內容改過了，請重新確認口播稿。',
      '前面的內容改過了，請重新確認提詞機。',
    ])
  })

  test('取代該步驟原本的提醒，重新定稿後消失', async () => {
    const { api, steps } = await removeOneNews()
    const { script } = await api.getEpisode()
    const edited = { ...script, opening: '改過的開場' }
    await api.saveScript(edited, { status: 'in-progress', reminder: SCRIPT_REMINDER })
    expect(getReminders(steps(), 'prompter')).not.toContain(SCRIPT_REMINDER)

    await api.saveScript(edited, { status: 'done', reminder: null })
    expect(getReminders(steps(), 'script')).toEqual([])
    expect(getReminders(steps(), 'prompter')).toEqual(['前面的內容改過了，請重新確認提詞機。'])
  })
})
