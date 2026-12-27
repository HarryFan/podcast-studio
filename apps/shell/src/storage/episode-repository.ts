import type { Episode, EpisodeApi } from '@podcast-studio/contracts'
import { createEpisodeApi } from '@podcast-studio/contracts/host'
import { createDemoEpisodes } from '@podcast-studio/contracts/mock'
import { readonly, ref, shallowRef } from 'vue'
import { parseEpisodes, serializeEpisodes } from './parse-episodes'

export const STORAGE_KEY = 'podcast-studio'

/**
 * 三集的資料都放在記憶體，每次修改就整份寫進瀏覽器。
 * 寫不進去時畫面照常能用，只是重新整理後會消失。
 *
 * getStorage 是函式，因為有些瀏覽器設定下，光是讀 window.localStorage 就會出錯。
 */
export function createEpisodeRepository(getStorage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  // 用 shallowRef：內容要維持一般物件，才能用 structuredClone 複製。
  const episodes = shallowRef<readonly Episode[]>([])
  const unreadable = ref(false)
  const saveFailed = ref(false)

  function persist(): boolean {
    try {
      getStorage().setItem(STORAGE_KEY, serializeEpisodes(episodes.value))
      saveFailed.value = false
    } catch (error) {
      console.error('寫入瀏覽器儲存空間失敗', error)
      saveFailed.value = true
    }
    return !saveFailed.value
  }

  function restore() {
    episodes.value = createDemoEpisodes()
    unreadable.value = false
    persist()
  }

  function load() {
    let raw: string | null = null
    try {
      raw = getStorage().getItem(STORAGE_KEY)
    } catch (error) {
      console.error('讀取瀏覽器儲存空間失敗', error)
    }
    if (raw === null) {
      restore()
      return
    }

    const saved = parseEpisodes(
      raw,
      createDemoEpisodes().map(({ id }) => id),
    )
    // 讀不懂時不能動原本的資料，等使用者決定要不要還原。
    if (saved) episodes.value = saved
    else unreadable.value = true
  }

  function find(id: string): Episode | undefined {
    return episodes.value.find((episode) => episode.id === id)
  }

  function getApi(id: string): EpisodeApi | undefined {
    if (!find(id)) return undefined
    return createEpisodeApi({
      read() {
        const episode = find(id)
        if (!episode) throw new Error(`找不到集數：${id}`)
        return episode
      },
      write(next) {
        episodes.value = episodes.value.map((episode) => (episode.id === id ? next : episode))
        return persist()
      },
    })
  }

  load()

  return {
    episodes: readonly(episodes),
    unreadable: readonly(unreadable),
    saveFailed: readonly(saveFailed),
    find,
    getApi,
    restore,
    retrySave: persist,
  }
}
