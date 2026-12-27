import { createEpisodeApi } from '../host'
import type { Episode, HostContext } from '../types'

/** 子站單獨執行時代替主站。資料只在記憶體裡，重新整理就還原。 */
export function createMemoryHost(initial: Episode): HostContext {
  let current = structuredClone(initial)

  return {
    api: createEpisodeApi({
      read: () => current,
      write(next) {
        current = next
        return true
      },
    }),
    // 單獨執行時沒有其他步驟可以切換，不會有人呼叫離開檢查。
    registerLeaveGuard: () => () => {},
  }
}
