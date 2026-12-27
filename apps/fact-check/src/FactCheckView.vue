<script setup lang="ts">
import type { NewsInput, NewsItem, Verdict } from '@podcast-studio/contracts'
import { ElButton, ElTag } from 'element-plus'
import { computed, ref } from 'vue'
import { confirm } from './confirm'
import { useHostContext } from './host-context'
import { isHttpUrl, MAX_NEWS } from './news-rules'
import { useNewsStore } from './news-store'
import NewsForm from './NewsForm.vue'
import { useUnsavedChanges } from './use-unsaved-changes'

const verdictTags: Record<Verdict, { label: string; type: 'success' | 'warning' | 'danger' | 'info' }> = {
  true: { label: '正確', type: 'success' },
  'partly-true': { label: '部分正確', type: 'warning' },
  false: { label: '錯誤', type: 'danger' },
  insufficient: { label: '證據不足', type: 'info' },
}

const NEW = Symbol('新增')
const emptyNews: NewsInput = { title: '', claim: '', newsUrl: '' }

const host = useHostContext()
const store = useNewsStore()
const { dirty, canDiscard } = useUnsavedChanges(host)

/** 同一時間只開一個表單：新增，或某一則新聞的 id。 */
const editing = ref<typeof NEW | string | null>(null)
const saving = ref(false)
const isFull = computed(() => store.news.length >= MAX_NEWS)

store.load(host.api)

function openForm(target: typeof editing.value) {
  dirty.value = false
  editing.value = target
}

async function switchForm(target: typeof editing.value) {
  if (await canDiscard()) openForm(target)
}

/** R-42：上一次還沒處理完就不再執行。 */
async function save(action: () => Promise<boolean>) {
  if (saving.value) return
  saving.value = true
  try {
    if (await action()) openForm(null)
  } finally {
    saving.value = false
  }
}

function saveNew(input: NewsInput) {
  return save(async () => {
    await store.add(host.api, input)
    return true
  })
}

function saveExisting(item: NewsItem, input: NewsInput) {
  return save(async () => {
    const losesResult = item.factCheck !== null && item.claim !== input.claim
    if (
      losesResult &&
      !(await confirm('修改說法', '修改說法後，原本的查核結果會清掉，需要重新查核。要繼續嗎？'))
    ) {
      return false
    }
    await store.update(host.api, item.id, input)
    return true
  })
}

async function remove(item: NewsItem) {
  if (!(await canDiscard())) return
  openForm(null)
  const message = `要刪除「${item.title}」嗎？對應的口播稿段落也會一起刪除，無法復原。`
  if (await confirm('刪除新聞', message)) await store.remove(host.api, item.id)
}
</script>

<template>
  <section class="fact-check">
    <h2>新聞清單</h2>
    <p v-if="store.loaded && store.news.length === 0">這一集還沒有新聞。</p>
    <ol v-else>
      <li v-for="item in store.news" :key="item.id" class="card">
        <NewsForm
          v-if="editing === item.id"
          v-model:dirty="dirty"
          :initial="item"
          :saving="saving"
          @save="saveExisting(item, $event)"
          @cancel="switchForm(null)"
        />
        <template v-else>
          <div class="heading">
            <h3>{{ item.title }}</h3>
            <ElTag
              v-if="item.factCheck"
              :type="verdictTags[item.factCheck.verdict].type"
              disable-transitions
            >
              {{ verdictTags[item.factCheck.verdict].label }}
            </ElTag>
            <ElTag v-else type="info" effect="plain" disable-transitions>未查核</ElTag>
          </div>
          <p class="claim">{{ item.claim }}</p>
          <p v-if="isHttpUrl(item.newsUrl)">
            <a :href="item.newsUrl" target="_blank" rel="noopener noreferrer">看新聞</a>
          </p>
          <ElButton :aria-label="`編輯：${item.title}`" @click="switchForm(item.id)">編輯</ElButton>
          <ElButton :aria-label="`刪除：${item.title}`" @click="remove(item)">刪除</ElButton>
        </template>
      </li>
    </ol>

    <div v-if="editing === NEW" class="card">
      <NewsForm
        v-model:dirty="dirty"
        :initial="emptyNews"
        :saving="saving"
        @save="saveNew"
        @cancel="switchForm(null)"
      />
    </div>
    <div v-else-if="store.loaded" class="add">
      <ElButton type="primary" :disabled="isFull" @click="switchForm(NEW)">新增新聞</ElButton>
      <span v-if="isFull">一集最多 {{ MAX_NEWS }} 則新聞</span>
    </div>
  </section>
</template>

<style scoped>
.fact-check h2 {
  margin: 0 0 16px;
  font-size: 1.25rem;
}

.fact-check ol {
  display: grid;
  gap: 12px;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}

.card {
  min-width: 0;
  padding: 16px;
  border: 1px solid #d8dbe0;
  border-radius: 8px;
  background: #fff;
  overflow-wrap: anywhere;
}

.heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.heading h3 {
  margin: 0;
  font-size: 1rem;
}

.card p {
  margin: 8px 0;
}

.claim {
  white-space: pre-line;
}

.add {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
</style>
