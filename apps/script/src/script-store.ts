import type { EpisodeApi, NewsItem, Script, StepReport, StepStatus } from '@podcast-studio/contracts'
import { isScriptBlank } from '@podcast-studio/contracts/host'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { copyScript, createDraftReport, isSameScript, limitText } from './script-rules'

const AUTOSAVE_DELAY = 1000
const emptyScript = (): Script => ({ opening: '', bodies: {}, closing: '' })

/** 開場、結尾，或某一則新聞的段落。 */
export type SectionId = 'opening' | 'closing' | { newsId: string }

export const useScriptStore = defineStore('script:draft', () => {
  const news = ref<NewsItem[]>([])
  const script = ref<Script>(emptyScript())
  const loaded = ref(false)
  /** idle 代表沒有東西要顯示，包含沒有真的存進瀏覽器的情況（R-39）。 */
  const saveState = ref<'idle' | 'saving' | 'saved'>('idle')
  const needsFinalizeAgain = ref(false)
  const blankError = ref(false)
  const finalizing = ref(false)

  let api: EpisodeApi | null = null
  let saved = emptyScript()
  let status: StepStatus = 'not-started'
  let settledState: 'idle' | 'saved' = 'idle'
  let timer: ReturnType<typeof setTimeout> | undefined
  /** 每次進出畫面都會加一，晚到的結果才不會寫到別集。 */
  let visit = 0

  async function enter(nextApi: EpisodeApi) {
    leave()
    const current = visit
    news.value = []
    script.value = emptyScript()
    loaded.value = false
    saveState.value = settledState = 'idle'
    needsFinalizeAgain.value = false
    blankError.value = false
    finalizing.value = false

    const episode = await nextApi.getEpisode()
    if (current !== visit) return
    api = nextApi
    news.value = episode.news
    script.value = copyScript(episode.script, episode.news)
    saved = copyScript(episode.script, episode.news)
    status = episode.steps.script.status
    loaded.value = true
  }

  /** 離開畫面前存下最後的輸入。 */
  function leave() {
    void flush()
    api = null
    visit += 1
  }

  function edit(section: SectionId, text: string) {
    const next = limitText(text)
    if (typeof section === 'object') script.value.bodies[section.newsId] = next
    else script.value[section] = next

    blankError.value = false
    saveState.value = 'saving'
    clearTimeout(timer)
    timer = setTimeout(flush, AUTOSAVE_DELAY)
  }

  /** 有改才存。api 會在第一個 await 之前寫完，所以離開畫面時不用等。 */
  async function flush() {
    clearTimeout(timer)
    if (!api) return
    if (isSameScript(script.value, saved)) saveState.value = settledState
    else await write(api, createDraftReport(script.value))
  }

  async function write(target: EpisodeApi, report: StepReport) {
    const current = visit
    const wasFinalized = status === 'done' || needsFinalizeAgain.value
    saved = copyScript(script.value, news.value)
    status = report.status
    needsFinalizeAgain.value = status === 'in-progress' && wasFinalized

    const { persisted } = await target.saveScript(saved, report)
    if (current !== visit) return
    settledState = persisted ? 'saved' : 'idle'
    if (isSameScript(script.value, saved)) saveState.value = settledState
  }

  async function finalize() {
    if (!api || finalizing.value) return
    finalizing.value = true
    clearTimeout(timer)
    try {
      if (isScriptBlank(script.value)) {
        await flush()
        blankError.value = true
      } else {
        await write(api, { status: 'done', reminder: null })
      }
    } finally {
      finalizing.value = false
    }
  }

  return {
    news,
    script,
    loaded,
    saveState,
    needsFinalizeAgain,
    blankError,
    finalizing,
    enter,
    leave,
    edit,
    flush,
    finalize,
  }
})
