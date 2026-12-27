import { onBeforeUnmount, ref } from 'vue'

/** 從呼叫時開始計時，元件卸載就停止。用開始時間相減，分頁在背景時也不會變慢。 */
export function useElapsedTime() {
  const startedAt = performance.now()
  const elapsedSeconds = ref(0)

  function update(): number {
    elapsedSeconds.value = Math.floor((performance.now() - startedAt) / 1000)
    return elapsedSeconds.value
  }

  const timer = setInterval(update, 200)
  onBeforeUnmount(() => clearInterval(timer))

  return { elapsedSeconds, update }
}
