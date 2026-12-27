import type { HostContext } from '@podcast-studio/contracts'
import { onBeforeUnmount, type Ref } from 'vue'
import { confirm } from './confirm'

/** R-14：有還沒儲存的內容時，離開前先問。 */
export function useUnsavedChanges(host: HostContext, dirty: Readonly<Ref<boolean>>) {
  let asking: Promise<boolean> | null = null

  /** 可以丟掉內容時回傳 true。詢問期間再次呼叫會共用同一個視窗。 */
  function canDiscard(hasChanges = dirty.value): Promise<boolean> {
    if (!hasChanges) return Promise.resolve(true)
    asking ??= confirm('離開', '還有沒確認的內容，離開後不會保留。要離開嗎？').finally(() => {
      asking = null
    })
    return asking
  }

  // 關閉分頁時，瀏覽器只允許顯示它自己的提醒。
  function warnBeforeUnload(event: BeforeUnloadEvent) {
    if (dirty.value) event.preventDefault()
  }

  const unregister = host.registerLeaveGuard(() => canDiscard())
  window.addEventListener('beforeunload', warnBeforeUnload)
  onBeforeUnmount(() => {
    unregister()
    window.removeEventListener('beforeunload', warnBeforeUnload)
  })

  return { canDiscard }
}
