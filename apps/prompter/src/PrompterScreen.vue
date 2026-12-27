<script setup lang="ts">
import { ElButton, ElMessage } from 'element-plus'
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { confirm } from './confirm'
import FontSizeControl from './FontSizeControl.vue'
import { useHostContext } from './host-context'
import { getCommand, type Command } from './key-commands'
import { FONT_SIZE_STEP, formatTime } from './prompter-rules'
import { usePrompterStore } from './prompter-store'
import { useElapsedTime } from './use-elapsed-time'
import { useFullscreen } from './use-fullscreen'

const host = useHostContext()
const store = usePrompterStore()
const { elapsedSeconds, update } = useElapsedTime()
const { isSupported, isFullscreen, request } = useFullscreen()

const screen = useTemplateRef('screen')
const content = useTemplateRef('content')
let asking: Promise<boolean> | null = null
let toast: ReturnType<typeof ElMessage> | undefined

/** 只留最新的一則，連續按鍵時才不會疊滿畫面。 */
function notify(message: string) {
  toast?.close()
  toast = ElMessage(message)
}

function next() {
  if (!store.next()) notify('已經是最後一段')
}

function mark() {
  const seconds = update()
  store.mark(seconds)
  notify(`已標記重錄 ${formatTime(seconds)}`)
}

function scroll(direction: 1 | -1) {
  content.value?.scrollBy({ top: direction * store.fontSize * 2 })
}

const actions: Record<Command, () => void> = {
  next,
  previous: store.previous,
  'scroll-up': () => scroll(-1),
  'scroll-down': () => scroll(1),
  larger: () => store.changeFontSize(FONT_SIZE_STEP),
  smaller: () => store.changeFontSize(-FONT_SIZE_STEP),
  mark,
}

/** 主站外框還在提詞畫面後面，Tab 不能跑到看不見的按鈕上。 */
function keepFocusInside(event: KeyboardEvent) {
  const buttons = [...(screen.value?.querySelectorAll('button') ?? [])]
  const position = buttons.findIndex((button) => button === document.activeElement)
  const leaving = event.shiftKey ? position <= 0 : position === -1 || position === buttons.length - 1
  if (!leaving) return
  event.preventDefault()
  buttons.at(event.shiftKey ? -1 : 0)?.focus()
}

function onKeydown(event: KeyboardEvent) {
  // 確認視窗開著時，按鍵是給視窗用的。
  if (asking) return
  if (event.key === 'Tab') {
    keepFocusInside(event)
    return
  }
  // 焦點在按鈕上時，空白鍵是按下那個按鈕。
  if (event.key === ' ' && event.target instanceof HTMLButtonElement) return
  const command = getCommand(event)
  if (!command) return
  event.preventDefault()
  actions[command]()
}

function confirmLeave(): Promise<boolean> {
  asking ??= confirm(
    '離開',
    '提詞還在進行，離開後計時會停止，已標記的重錄會保留。要離開嗎？',
  ).finally(() => {
    asking = null
  })
  return asking
}

// 關閉分頁時，瀏覽器只允許顯示它自己的提醒。
function warnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault()
}

const unregister = host.registerLeaveGuard(confirmLeave)

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('beforeunload', warnBeforeUnload)
  content.value?.focus()
  void request()
})

onBeforeUnmount(() => {
  unregister()
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('beforeunload', warnBeforeUnload)
})

watch(
  () => store.index,
  async () => {
    await nextTick()
    content.value?.scrollTo({ top: 0 })
  },
)
</script>

<template>
  <section ref="screen" class="screen" aria-label="提詞中">
    <header>
      <h2>{{ store.section?.label }}</h2>
      <span>{{ store.index + 1 }}／{{ store.sections.length }}</span>
      <span role="timer" aria-label="已錄時間">{{ formatTime(elapsedSeconds) }}</span>
    </header>
    <div
      ref="content"
      class="content"
      tabindex="-1"
      :style="{ fontSize: `${store.fontSize}px` }"
    >
      <p>{{ store.section?.text }}</p>
    </div>
    <!-- 用滑鼠按按鈕時不移動焦點，接著按空白鍵才會換段。 -->
    <footer @mousedown.prevent>
      <ElButton @click="store.previous">上一段</ElButton>
      <ElButton @click="next">下一段</ElButton>
      <FontSizeControl />
      <ElButton @click="mark">標記重錄</ElButton>
      <ElButton v-if="isSupported && !isFullscreen" @click="request">全螢幕</ElButton>
      <ElButton @click="store.end">結束</ElButton>
    </footer>
  </section>
</template>

<style scoped>
.screen {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  background: #0f1115;
  color: #fff;
}

header,
footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  padding: 12px 16px;
}

header {
  color: #c4c9d1;
}

h2 {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: 1rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[role='timer'] {
  font-variant-numeric: tabular-nums;
}

.content {
  overflow-y: auto;
  overscroll-behavior: contain;
  outline: none;
}

.content p {
  max-width: 20em;
  margin: 0 auto;
  padding: 0.5em 16px;
  line-height: 1.6;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

footer {
  justify-content: center;
}

footer :deep(.el-button) {
  margin-left: 0;
}
</style>
