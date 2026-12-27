import type { NewsItem } from '@podcast-studio/contracts'
import { onBeforeUnmount, ref, shallowRef } from 'vue'
import { createMockChecker, type CheckOutcome } from './mock-checker'

/** 同一時間只查一則。取消後，晚到的結果會被丟掉。 */
export function useCheckRequest() {
  const check = createMockChecker()
  const pending = ref(false)
  const outcome = shallowRef<CheckOutcome | null>(null)
  let latest = 0

  function cancel() {
    latest += 1
    pending.value = false
    outcome.value = null
  }

  async function run(news: NewsItem) {
    cancel()
    const current = latest
    pending.value = true
    const result = await check(news)
    if (current !== latest) return
    pending.value = false
    outcome.value = result
  }

  onBeforeUnmount(cancel)

  return { pending, outcome, run, cancel }
}
