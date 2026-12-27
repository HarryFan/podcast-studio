import { onBeforeUnmount, ref } from 'vue'

/**
 * 對整個頁面要求全螢幕，不是只對提詞畫面，彈窗和短暫提示才看得到。
 * 瀏覽器不允許時不處理，提詞畫面本來就蓋滿視窗。
 */
export function useFullscreen() {
  const root = document.documentElement
  const isSupported = document.fullscreenEnabled
  const isFullscreen = ref(false)
  let active = true

  function update() {
    isFullscreen.value = document.fullscreenElement === root
  }

  async function exit() {
    if (document.fullscreenElement !== root) return
    try {
      await document.exitFullscreen()
    } catch (error) {
      console.error('離開全螢幕失敗', error)
    }
  }

  async function request() {
    if (!isSupported) return
    try {
      await root.requestFullscreen()
    } catch {
      return
    }
    // 進入全螢幕需要一點時間，這時可能已經離開提詞畫面。
    if (!active) await exit()
  }

  update()
  document.addEventListener('fullscreenchange', update)
  onBeforeUnmount(() => {
    active = false
    document.removeEventListener('fullscreenchange', update)
    void exit()
  })

  return { isSupported, isFullscreen, request }
}
