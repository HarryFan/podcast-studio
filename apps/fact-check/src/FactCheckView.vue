<script setup lang="ts">
import type { FactCheckResult, NewsInput, NewsItem } from '@podcast-studio/contracts'
import { ElButton, ElTag } from 'element-plus'
import { computed, ref } from 'vue'
import CheckForm from './CheckForm.vue'
import { confirm } from './confirm'
import { useHostContext } from './host-context'
import { isHttpUrl, MAX_NEWS } from './news-rules'
import { useNewsStore } from './news-store'
import NewsForm from './NewsForm.vue'
import { useCheckRequest } from './use-check-request'
import { useUnsavedChanges } from './use-unsaved-changes'
import { getVerdict } from './verdicts'

const NEW = Symbol('新增')
const emptyNews: NewsInput = { title: '', claim: '', newsUrl: '' }

const host = useHostContext()
const store = useNewsStore()
const { pending, outcome, run, cancel } = useCheckRequest()

/** 正在操作哪一則。同一則可以同時打開新聞表單和查核表單。 */
const active = ref<typeof NEW | string | null>(null)
const newsFormOpen = ref(false)
const checkFormOpen = ref(false)
const newsDirty = ref(false)
const checkDirty = ref(false)
const saving = ref(false)

const { canDiscard } = useUnsavedChanges(
  host,
  computed(() => newsDirty.value || checkDirty.value),
)
const isFull = computed(() => store.news.length >= MAX_NEWS)

store.load(host.api)

function closeNewsForm() {
  newsFormOpen.value = false
  newsDirty.value = false
}

function closeCheckForm() {
  cancel()
  checkFormOpen.value = false
  checkDirty.value = false
}

/** 改去操作另一則之前，先問要不要丟掉目前的內容（R-14）。 */
async function activate(target: typeof NEW | string): Promise<boolean> {
  if (active.value === target) return true
  if (!(await canDiscard())) return false
  closeNewsForm()
  closeCheckForm()
  active.value = target
  return true
}

async function openNewsForm(target: typeof NEW | string) {
  if (await activate(target)) newsFormOpen.value = true
}

async function cancelNewsForm() {
  if (await canDiscard(newsDirty.value)) closeNewsForm()
}

async function cancelCheckForm() {
  if (await canDiscard(checkDirty.value)) closeCheckForm()
}

async function startCheck(item: NewsItem) {
  if (!(await activate(item.id)) || pending.value) return
  checkFormOpen.value = true
  await run(item)
}

/** R-42：上一次還沒處理完就不再執行。 */
async function save(action: () => Promise<void>) {
  if (saving.value) return
  saving.value = true
  try {
    await action()
  } finally {
    saving.value = false
  }
}

function saveNew(input: NewsInput) {
  return save(async () => {
    await store.add(host.api, input)
    closeNewsForm()
  })
}

function saveExisting(item: NewsItem, input: NewsInput) {
  return save(async () => {
    const claimChanged = item.claim !== input.claim
    const losesResult = claimChanged && item.factCheck !== null
    if (
      losesResult &&
      !(await confirm('修改說法', '修改說法後，原本的查核結果會清掉，需要重新查核。要繼續嗎？'))
    ) {
      return
    }
    await store.update(host.api, item.id, input)
    closeNewsForm()
    if (losesResult) closeCheckForm()
    // 還在等的建議是依照舊說法查的，不能帶進表單。
    else if (claimChanged) cancel()
  })
}

function confirmCheck(item: NewsItem, result: FactCheckResult) {
  return save(async () => {
    await store.confirmCheck(host.api, item.id, result)
    closeCheckForm()
  })
}

async function remove(item: NewsItem) {
  if (!(await activate(item.id))) return
  const message = `要刪除「${item.title}」嗎？對應的口播稿段落也會一起刪除，無法復原。`
  if (!(await confirm('刪除新聞', message))) return
  await store.remove(host.api, item.id)
  closeNewsForm()
  closeCheckForm()
}
</script>

<template>
  <section class="fact-check">
    <h2>新聞清單</h2>
    <p v-if="store.loaded && store.news.length === 0">這一集還沒有新聞。</p>
    <ol v-else>
      <li v-for="item in store.news" :key="item.id" class="card">
        <NewsForm
          v-if="active === item.id && newsFormOpen"
          v-model:dirty="newsDirty"
          :initial="item"
          :saving="saving"
          @save="saveExisting(item, $event)"
          @cancel="cancelNewsForm"
        />
        <template v-else>
          <div class="heading">
            <h3>{{ item.title }}</h3>
            <ElTag
              v-if="item.factCheck"
              :type="getVerdict(item.factCheck.verdict).tagType"
              disable-transitions
            >
              {{ getVerdict(item.factCheck.verdict).label }}
            </ElTag>
            <ElTag v-else type="info" effect="plain" disable-transitions>未查核</ElTag>
          </div>
          <p class="claim">{{ item.claim }}</p>
          <p v-if="isHttpUrl(item.newsUrl)">
            <a :href="item.newsUrl" target="_blank" rel="noopener noreferrer">看新聞</a>
          </p>
          <ElButton
            :aria-label="`${active === item.id && pending ? '查核中…' : '查核'}：${item.title}`"
            :disabled="active === item.id && pending"
            @click="startCheck(item)"
          >
            {{ active === item.id && pending ? '查核中…' : '查核' }}
          </ElButton>
          <ElButton :aria-label="`編輯：${item.title}`" @click="openNewsForm(item.id)">編輯</ElButton>
          <ElButton :aria-label="`刪除：${item.title}`" @click="remove(item)">刪除</ElButton>
        </template>
        <CheckForm
          v-if="active === item.id && checkFormOpen"
          v-model:dirty="checkDirty"
          :initial="item.factCheck"
          :outcome="outcome"
          :pending="pending"
          :saving="saving"
          @confirm="confirmCheck(item, $event)"
          @cancel="cancelCheckForm"
        />
      </li>
    </ol>

    <div v-if="active === NEW && newsFormOpen" class="card">
      <NewsForm
        v-model:dirty="newsDirty"
        :initial="emptyNews"
        :saving="saving"
        @save="saveNew"
        @cancel="cancelNewsForm"
      />
    </div>
    <div v-else-if="store.loaded" class="add">
      <ElButton type="primary" :disabled="isFull" @click="openNewsForm(NEW)">新增新聞</ElButton>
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
