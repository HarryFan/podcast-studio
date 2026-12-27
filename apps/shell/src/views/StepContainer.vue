<script setup lang="ts">
import { CONTRACT_VERSION, type StepId } from '@podcast-studio/contracts'
import { ElButton } from 'element-plus'
import { onBeforeUnmount, onErrorCaptured, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { faultDemo } from '../remotes'
import type { StepLoadResult } from '../remotes/load-step'
import { STEP_LABELS } from '../steps'

const props = defineProps<{ step: StepId }>()

const route = useRoute()
const router = useRouter()
const label = STEP_LABELS[props.step]
const result = ref<
  Exclude<StepLoadResult, { status: 'ready' }> | { status: 'loading' | 'ready' | 'crashed' }
>({ status: 'loading' })
/** 每次載入都會加一，只有最新一次的結果算數。 */
let latest = 0

onBeforeUnmount(() => {
  latest += 1
})

async function load() {
  const current = ++latest
  result.value = { status: 'loading' }
  const loaded = await faultDemo.loadStep(props.step)
  // 載入期間使用者可能已經切到別的步驟，或改了容錯示範。
  if (current !== latest) return
  if (loaded.status !== 'ready') {
    result.value = loaded
    return
  }

  // 目前網址只對到容器，要等子站的路由掛上去，重新比對後才有子站的畫面。
  if (route.matched.at(-1)?.name === props.step) {
    for (const remoteRoute of loaded.routes) router.addRoute(props.step, remoteRoute)
    await router.replace({ path: route.path, query: route.query, hash: route.hash, force: true })
    if (current !== latest) return
  }
  result.value = { status: 'ready' }
}

load()

watch(() => faultDemo.modes[props.step], load)

// R-37：子站出錯時只換掉這一區，不讓錯誤影響主站。
onErrorCaptured((error) => {
  console.error(`子站 ${props.step} 發生錯誤`, error)
  if (result.value.status === 'ready') result.value = { status: 'crashed' }
  return false
})
</script>

<template>
  <RouterView v-if="result.status === 'ready'" />
  <p v-else-if="result.status === 'loading'" role="status">載入中…</p>
  <section
    v-else-if="result.status === 'failed' || result.status === 'crashed'"
    class="problem"
    role="alert"
  >
    <h2>{{ label }}{{ result.status === 'failed' ? '載入失敗' : '發生錯誤' }}</h2>
    <p>其他步驟仍可使用。</p>
    <ElButton type="primary" @click="load">重試</ElButton>
  </section>
  <section v-else-if="result.status === 'incompatible'" class="problem" role="alert">
    <h2>{{ label }}的版本不合</h2>
    <p>主站的契約版本是 {{ CONTRACT_VERSION }}，子站是 {{ result.remoteVersion }}。</p>
  </section>
</template>

<style scoped>
.problem {
  padding: 32px 16px;
  border: 1px solid #d8dbe0;
  border-radius: 8px;
  background: #fff;
  text-align: center;
}

.problem h2 {
  margin: 0;
  font-size: 1.25rem;
}
</style>
