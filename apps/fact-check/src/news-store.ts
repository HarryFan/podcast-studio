import type { EpisodeApi, FactCheckResult, NewsInput, NewsItem } from '@podcast-studio/contracts'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { createReport } from './news-rules'

export const useNewsStore = defineStore('fact-check:news', () => {
  const news = ref<NewsItem[]>([])
  const loaded = ref(false)

  async function refresh(api: EpisodeApi) {
    news.value = (await api.getEpisode()).news
    loaded.value = true
  }

  /** store 會跨集數留著，換一集時要先清掉上一集的內容。 */
  async function load(api: EpisodeApi) {
    news.value = []
    loaded.value = false
    await refresh(api)
  }

  async function add(api: EpisodeApi, input: NewsInput) {
    await api.addNews(input, createReport([...news.value, { factCheck: null }]))
    await refresh(api)
  }

  async function update(api: EpisodeApi, newsId: string, input: NewsInput) {
    const next = news.value.map((item) =>
      item.id === newsId && item.claim !== input.claim ? { factCheck: null } : item,
    )
    await api.updateNews(newsId, input, createReport(next))
    await refresh(api)
  }

  async function remove(api: EpisodeApi, newsId: string) {
    await api.removeNews(newsId, createReport(news.value.filter(({ id }) => id !== newsId)))
    await refresh(api)
  }

  async function confirmCheck(api: EpisodeApi, newsId: string, factCheck: FactCheckResult) {
    const next = news.value.map((item) => (item.id === newsId ? { factCheck } : item))
    await api.saveFactCheck(newsId, factCheck, createReport(next))
    await refresh(api)
  }

  return { news, loaded, load, add, update, remove, confirmCheck }
})
