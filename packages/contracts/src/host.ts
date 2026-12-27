import type {
  Episode,
  EpisodeApi,
  FactCheckResult,
  NewsInput,
  NewsItem,
  SaveResult,
  Script,
  StepId,
  StepReport,
} from './types'

export const STEP_ORDER: readonly StepId[] = ['fact-check', 'script', 'prompter']

/** R-03 的文字。主站刪除新聞後稿子變成空白時也要用，所以放在這裡。 */
export const SCRIPT_REMINDER = '口播稿還沒定稿，內容可能會再修改。'

export interface EpisodeSource {
  /** 回傳目前的資料。內容要是一般物件，不能是 Vue 的 reactive。 */
  read(): Episode
  /** 同步寫入，回傳有沒有真的存下來。 */
  write(next: Episode): boolean
}

export function isScriptBlank(script: Script): boolean {
  return [script.opening, script.closing, ...Object.values(script.bodies)].every(
    (text) => text.trim() === '',
  )
}

function normalizeNews(input: NewsInput): NewsInput {
  return {
    title: input.title.trim(),
    claim: input.claim.trim(),
    newsUrl: input.newsUrl.trim(),
  }
}

function normalizeFactCheck(result: FactCheckResult): FactCheckResult {
  return {
    verdict: result.verdict,
    sourceName: result.sourceName.trim(),
    sourceUrl: result.sourceUrl.trim(),
    note: result.note.trim(),
  }
}

/** 每則新聞都補上段落，已經刪除的新聞不留。 */
function normalizeScript(script: Script, news: NewsItem[]): Script {
  return {
    opening: script.opening,
    bodies: Object.fromEntries(news.map(({ id }) => [id, script.bodies[id] ?? ''])),
    closing: script.closing,
  }
}

function isSame<T extends object>(a: T, b: T): boolean {
  return (Object.keys(a) as (keyof T)[]).every((key) => a[key] === b[key])
}

function isSameScript(a: Script, b: Script): boolean {
  return a.opening === b.opening && a.closing === b.closing && isSame(a.bodies, b.bodies)
}

function applyReport(episode: Episode, step: StepId, report: StepReport) {
  episode.steps[step] = {
    status: report.status,
    reminder: report.reminder,
    needsReconfirm: report.status === 'in-progress' && episode.steps[step].needsReconfirm,
  }
}

/** R-04：前面的內容改了，後面已完成的步驟要重新確認。 */
function reopenLaterSteps(episode: Episode, changedStep: StepId) {
  for (const step of STEP_ORDER.slice(STEP_ORDER.indexOf(changedStep) + 1)) {
    if (episode.steps[step].status !== 'done') continue
    episode.steps[step] = { status: 'in-progress', reminder: null, needsReconfirm: true }
  }
}

function findNews(episode: Episode, newsId: string): NewsItem {
  const item = episode.news.find(({ id }) => id === newsId)
  if (!item) throw new Error(`找不到新聞：${newsId}`)
  return item
}

/**
 * 主站和單獨執行的 mock 共用的存取邏輯，差別只在 source 把資料存到哪裡。
 *
 * 每個方法在第一個 await 之前就寫完，關閉分頁前的最後一次儲存才來得及。
 */
export function createEpisodeApi(source: EpisodeSource): EpisodeApi {
  /** change 回傳這一步的內容有沒有變。 */
  function save(step: StepId, report: StepReport, change: (draft: Episode) => boolean): SaveResult {
    const draft = structuredClone(source.read())
    const changed = change(draft)
    applyReport(draft, step, report)
    if (changed) reopenLaterSteps(draft, step)
    return { persisted: source.write(draft) }
  }

  return {
    async getEpisode() {
      return structuredClone(source.read())
    },

    async addNews(input, report) {
      const news: NewsItem = { id: crypto.randomUUID(), ...normalizeNews(input), factCheck: null }
      const result = save('fact-check', report, (draft) => {
        draft.news.push({ ...news })
        return true
      })
      return { ...result, news }
    },

    async updateNews(newsId, input, report) {
      return save('fact-check', report, (draft) => {
        const item = findNews(draft, newsId)
        const next = normalizeNews(input)
        const changed =
          item.title !== next.title || item.claim !== next.claim || item.newsUrl !== next.newsUrl
        if (item.claim !== next.claim) item.factCheck = null
        Object.assign(item, next)
        return changed
      })
    },

    async removeNews(newsId, report) {
      return save('fact-check', report, (draft) => {
        findNews(draft, newsId)
        draft.news = draft.news.filter(({ id }) => id !== newsId)
        delete draft.script.bodies[newsId]
        if (isScriptBlank(draft.script)) {
          draft.steps.script = {
            status: 'not-started',
            reminder: SCRIPT_REMINDER,
            needsReconfirm: false,
          }
        }
        return true
      })
    },

    async saveFactCheck(newsId, result, report) {
      return save('fact-check', report, (draft) => {
        const item = findNews(draft, newsId)
        const next = normalizeFactCheck(result)
        const changed = !item.factCheck || !isSame(item.factCheck, next)
        item.factCheck = next
        return changed
      })
    },

    async saveScript(script, report) {
      return save('script', report, (draft) => {
        const previous = normalizeScript(draft.script, draft.news)
        draft.script = normalizeScript(script, draft.news)
        return !isSameScript(previous, draft.script)
      })
    },

    async savePrompter(state, report) {
      return save('prompter', report, (draft) => {
        draft.prompter = {
          fontSize: state.fontSize,
          retakes: state.retakes.map((retake) => ({ ...retake })),
        }
        return true
      })
    },
  }
}
