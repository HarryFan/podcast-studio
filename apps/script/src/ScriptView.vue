<script setup lang="ts">
import { ElButton } from 'element-plus'
import { onBeforeUnmount } from 'vue'
import FactCheckNote from './FactCheckNote.vue'
import { useHostContext } from './host-context'
import { useScriptStore } from './script-store'
import ScriptSection from './ScriptSection.vue'

const host = useHostContext()
const store = useScriptStore()

store.enter(host.api)

// 關閉分頁或重新整理時不會觸發卸載，要另外存。
window.addEventListener('pagehide', store.flush)
onBeforeUnmount(() => {
  window.removeEventListener('pagehide', store.flush)
  store.leave()
})
</script>

<template>
  <div v-if="store.loaded" class="script">
    <header>
      <h2>口播稿</h2>
      <p role="status">
        <template v-if="store.saveState === 'saving'">儲存中…</template>
        <template v-else-if="store.saveState === 'saved'">已儲存</template>
      </p>
    </header>
    <p v-if="store.needsFinalizeAgain" class="notice" role="status">稿子改過了，請重新定稿。</p>

    <ScriptSection label="開場" :text="store.script.opening" @edit="store.edit('opening', $event)" />
    <ScriptSection
      v-for="item in store.news"
      :key="item.id"
      :label="item.title"
      :text="store.script.bodies[item.id] ?? ''"
      @edit="store.edit({ newsId: item.id }, $event)"
    >
      <FactCheckNote :result="item.factCheck" />
    </ScriptSection>
    <ScriptSection label="結尾" :text="store.script.closing" @edit="store.edit('closing', $event)" />

    <div class="finalize">
      <ElButton type="primary" :disabled="store.finalizing" @click="store.finalize">定稿</ElButton>
      <span v-if="store.blankError" class="error" role="alert">稿子還是空白，不能定稿。</span>
    </div>
  </div>
</template>

<style scoped>
.script {
  display: grid;
  gap: 16px;
}

header,
.finalize {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

h2 {
  margin: 0;
  font-size: 1.25rem;
}

header p {
  margin: 0;
  color: #5c6370;
}

.notice {
  margin: 0;
  padding: 12px 16px;
  border-radius: 8px;
  background: #fff4d6;
  color: #5f4300;
}

.error {
  color: #b42318;
}
</style>
