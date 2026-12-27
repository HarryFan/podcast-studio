<script setup lang="ts">
import { ElButton } from 'element-plus'
import { computed } from 'vue'
import { confirm } from './confirm'
import FontSizeControl from './FontSizeControl.vue'
import { useHostContext } from './host-context'
import { estimateSeconds, formatTime } from './prompter-rules'
import { usePrompterStore } from './prompter-store'
import PrompterScreen from './PrompterScreen.vue'

const host = useHostContext()
const store = usePrompterStore()
const isBlank = computed(() => store.sections.length === 0)

store.enter(host.api)

async function restart() {
  const count = store.retakes.length
  const message = `重新開始會清掉這次的計時和 ${count} 筆重錄標記。要重新開始嗎？`
  if (count === 0 || (await confirm('重新開始', message))) store.start()
}
</script>

<template>
  <PrompterScreen v-if="store.phase === 'prompting'" />
  <section v-else-if="store.phase !== 'loading'" class="panel">
    <template v-if="store.phase === 'ready'">
      <h2>準備提詞</h2>
      <dl>
        <div>
          <dt>段落數</dt>
          <dd>{{ store.sections.length }}</dd>
        </div>
        <div>
          <dt>預估總長度</dt>
          <dd>{{ formatTime(estimateSeconds(store.sections)) }}</dd>
        </div>
        <div>
          <dt>字級</dt>
          <dd><FontSizeControl /></dd>
        </div>
      </dl>
    </template>
    <template v-else>
      <h2>重錄清單</h2>
      <p v-if="store.retakes.length === 0">沒有重錄標記。</p>
      <ul v-else>
        <li v-for="retake in store.retakes" :key="retake.id">
          <span class="time">{{ formatTime(retake.elapsedSeconds) }}</span>
          <span class="label">{{ retake.sectionLabel }}</span>
          <ElButton
            :aria-label="`刪除：${formatTime(retake.elapsedSeconds)} ${retake.sectionLabel}`"
            @click="store.removeRetake(retake.id)"
          >
            刪除
          </ElButton>
        </li>
      </ul>
    </template>

    <div class="actions">
      <ElButton
        v-if="store.phase === 'ready'"
        type="primary"
        :disabled="isBlank"
        @click="store.start"
      >
        開始
      </ElButton>
      <template v-else>
        <ElButton type="primary" :disabled="isBlank" @click="store.complete">錄完了</ElButton>
        <ElButton :disabled="isBlank" @click="restart">重新開始</ElButton>
      </template>
      <span v-if="isBlank">還沒有稿子，請先到口播稿寫內容。</span>
    </div>
  </section>
</template>

<style scoped>
.panel {
  padding: 16px;
  border: 1px solid #d8dbe0;
  border-radius: 8px;
  background: #fff;
}

h2 {
  margin: 0 0 16px;
  font-size: 1.25rem;
}

dl {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 48px;
  margin: 0 0 24px;
}

dt {
  color: #5c6370;
  font-size: 0.875rem;
}

dd {
  margin: 4px 0 0;
}

ul {
  margin: 0 0 24px;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #d8dbe0;
}

.time {
  font-variant-numeric: tabular-nums;
}

.label {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.actions :deep(.el-button) {
  margin-left: 0;
}
</style>
