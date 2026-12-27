import type { RouteRecordRaw } from 'vue-router'

export type StepId = 'fact-check' | 'script' | 'prompter'
export type StepStatus = 'not-started' | 'in-progress' | 'done'
export type Verdict = 'true' | 'partly-true' | 'false' | 'insufficient'

/** 子站每次寫入時，一併回報自己這一步的狀態 */
export interface StepReport {
  status: StepStatus
  /** 給後面步驟看的提醒（R-03），已完成時是 null */
  reminder: string | null
}

export interface StepState extends StepReport {
  /** R-04，只由主站設定；該步驟回報 done 時清掉 */
  needsReconfirm: boolean
}

/** persisted 是 false 時，資料只在記憶體裡（R-39） */
export interface SaveResult {
  persisted: boolean
}

export interface FactCheckResult {
  verdict: Verdict
  sourceName: string
  sourceUrl: string
  note: string
}

export interface NewsInput {
  title: string
  claim: string
  newsUrl: string
}

export interface NewsItem extends NewsInput {
  id: string
  /** null 代表未查核 */
  factCheck: FactCheckResult | null
}

export interface Script {
  opening: string
  /** key 是新聞 id */
  bodies: Record<string, string>
  closing: string
}

export interface Retake {
  id: string
  sectionId: string
  sectionLabel: string
  elapsedSeconds: number
}

export interface PrompterState {
  fontSize: number
  retakes: Retake[]
}

export interface Episode {
  id: string
  number: string
  title: string
  news: NewsItem[]
  script: Script
  prompter: PrompterState
  steps: Record<StepId, StepState>
}

export interface EpisodeApi {
  getEpisode(): Promise<Episode>
  addNews(input: NewsInput, report: StepReport): Promise<SaveResult & { news: NewsItem }>
  updateNews(newsId: string, input: NewsInput, report: StepReport): Promise<SaveResult>
  removeNews(newsId: string, report: StepReport): Promise<SaveResult>
  saveFactCheck(newsId: string, result: FactCheckResult, report: StepReport): Promise<SaveResult>
  saveScript(script: Script, report: StepReport): Promise<SaveResult>
  savePrompter(state: PrompterState, report: StepReport): Promise<SaveResult>
}

/** 主站用 HOST_CONTEXT_KEY 注入給子站 */
export interface HostContext {
  /** 已經綁定目前這一集 */
  api: EpisodeApi
  /** 主站要切掉子站前會呼叫；回傳 false 就留在原處。回傳取消註冊的函式 */
  registerLeaveGuard(guard: () => Promise<boolean>): () => void
}

/** 子站的 ./routes 要匯出的內容 */
export interface RemoteModule {
  contractVersion: string
  routes: RouteRecordRaw[]
}
