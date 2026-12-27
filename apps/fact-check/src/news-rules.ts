import type { NewsInput, NewsItem, StepReport } from '@podcast-studio/contracts'

export const MAX_NEWS = 20

export type NewsErrors = Partial<Record<keyof NewsInput, string>>

export function trimNews(input: NewsInput): NewsInput {
  return {
    title: input.title.trim(),
    claim: input.claim.trim(),
    newsUrl: input.newsUrl.trim(),
  }
}

export function isSameNews(a: NewsInput, b: NewsInput): boolean {
  const left = trimNews(a)
  const right = trimNews(b)
  return left.title === right.title && left.claim === right.claim && left.newsUrl === right.newsUrl
}

/** 一個表情符號算一個字，跟原生 maxlength 的算法不同。 */
export function countCharacters(text: string): number {
  return Array.from(text).length
}

export function isHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) && URL.canParse(url)
}

export function validateUrl(url: string): string | undefined {
  if (!isHttpUrl(url)) return '網址要以 http:// 或 https:// 開頭'
  if (countCharacters(url) > 500) return '網址最多 500 個字元'
  return undefined
}

/** R-06。傳入的內容要先去掉頭尾空白。 */
export function validateNews({ title, claim, newsUrl }: NewsInput): NewsErrors {
  const errors: NewsErrors = {}
  if (!title) errors.title = '請輸入新聞標題'
  else if (countCharacters(title) > 60) errors.title = '新聞標題最多 60 字'

  if (!claim) errors.claim = '請輸入要查核的說法'
  else if (countCharacters(claim) > 300) errors.claim = '要查核的說法最多 300 字'

  const urlError = newsUrl ? validateUrl(newsUrl) : undefined
  if (urlError) errors.newsUrl = urlError
  return errors
}

/** R-15，以及給後面步驟看的提醒（R-03）。 */
export function createReport(news: Pick<NewsItem, 'factCheck'>[]): StepReport {
  if (news.length === 0) {
    return { status: 'not-started', reminder: '這一集還沒有新聞，請先到事實查核新增。' }
  }
  const unchecked = news.filter(({ factCheck }) => !factCheck).length
  if (unchecked === 0) return { status: 'done', reminder: null }
  return { status: 'in-progress', reminder: `事實查核還有 ${unchecked} 則沒查完。` }
}
