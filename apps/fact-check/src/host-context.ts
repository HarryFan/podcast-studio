import { HOST_CONTEXT_KEY, type HostContext } from '@podcast-studio/contracts'
import { inject } from 'vue'

export function useHostContext(): HostContext {
  const context = inject<HostContext>(HOST_CONTEXT_KEY)
  if (!context) throw new Error('沒有注入 HostContext，請從主站載入，或用單獨執行的入口打開。')
  return context
}
