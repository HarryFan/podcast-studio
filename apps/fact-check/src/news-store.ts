import type { EpisodeApi, NewsItem } from '@podcast-studio/contracts'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useNewsStore = defineStore('fact-check:news', () => {
  const news = ref<NewsItem[]>([])

  async function load(api: EpisodeApi) {
    news.value = (await api.getEpisode()).news
  }

  return { news, load }
})
