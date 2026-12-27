import type { FactCheckResult, NewsItem } from '@podcast-studio/contracts'
import { createDemoEpisodes } from '@podcast-studio/contracts/mock'

export type CheckOutcome =
  | { type: 'suggested'; result: FactCheckResult }
  | { type: 'failed' }
  | { type: 'not-found' }

const DELAY = 1000
const FAILS_FIRST = 'demo-02-news-3'

/** 示範資料裡還沒查核的新聞。其他新聞的建議就是示範資料裡的結果。 */
const uncheckedSuggestions: Record<string, FactCheckResult> = {
  'demo-02-news-2': {
    verdict: 'false',
    sourceName: '白鷺客運公開說明',
    sourceUrl: 'https://example.com/sources/no-wheels',
    note: '站牌底座是水泥，沒有輪子。三次都是施工單位用推車搬的。',
  },
  'demo-02-news-3': {
    verdict: 'partly-true',
    sourceName: '白鷺路乘客問卷',
    sourceUrl: 'https://example.com/sources/passenger-survey',
    note: '多走的時間平均是四分鐘，只有住在最遠那一區的乘客接近十分鐘。',
  },
}

/** 說法改過的新聞算查無資料，所以連說法一起比對。 */
function findSuggestion({ id, claim }: NewsItem): FactCheckResult | null {
  const original = createDemoEpisodes()
    .flatMap(({ news }) => news)
    .find((item) => item.id === id)
  if (original?.claim !== claim) return null
  return original.factCheck ?? uncheckedSuggestions[id] ?? null
}

/** 每次進入事實查核都要重新建立，「第一次失敗」才會重新算。 */
export function createMockChecker() {
  let hasFailed = false

  return async function check(news: NewsItem): Promise<CheckOutcome> {
    const result = findSuggestion(news)
    const fails = result !== null && news.id === FAILS_FIRST && !hasFailed
    if (fails) hasFailed = true

    await new Promise((resolve) => setTimeout(resolve, DELAY))
    if (fails) return { type: 'failed' }
    return result ? { type: 'suggested', result } : { type: 'not-found' }
  }
}
