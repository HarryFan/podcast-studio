<script setup lang="ts">
import type { FactCheckResult, Verdict } from '@podcast-studio/contracts'
import { computed } from 'vue'

const props = defineProps<{ result: FactCheckResult | null }>()

const labels: Record<Verdict, string> = {
  true: '正確',
  'partly-true': '部分正確',
  false: '錯誤',
  insufficient: '證據不足',
}

const warning = computed(() => {
  if (!props.result) return '這則還沒查核。'
  if (props.result.verdict === 'false') return '查核結果是錯誤，不要當成事實講。'
  if (props.result.verdict === 'insufficient') return '證據不足，請說明還沒證實，或不要講。'
  return null
})

/** 只有 http 和 https 才做成連結。 */
const isLink = computed(() => /^https?:\/\//i.test(props.result?.sourceUrl ?? ''))
</script>

<template>
  <aside aria-label="查核結果">
    <p v-if="warning" class="warning">{{ warning }}</p>
    <dl v-if="result">
      <dt>查核結果</dt>
      <dd>{{ labels[result.verdict] }}</dd>
      <template v-if="result.sourceName">
        <dt>來源名稱</dt>
        <dd>{{ result.sourceName }}</dd>
      </template>
      <template v-if="result.sourceUrl">
        <dt>來源網址</dt>
        <dd>
          <a v-if="isLink" :href="result.sourceUrl" target="_blank" rel="noopener noreferrer">{{
            result.sourceUrl
          }}</a>
          <template v-else>{{ result.sourceUrl }}</template>
        </dd>
      </template>
      <template v-if="result.note">
        <dt>查核說明</dt>
        <dd class="note">{{ result.note }}</dd>
      </template>
    </dl>
  </aside>
</template>

<style scoped>
aside {
  min-width: 0;
  overflow-wrap: anywhere;
}

.warning {
  margin: 0 0 12px;
  padding: 8px 12px;
  border-radius: 8px;
  background: #fff4d6;
  color: #5f4300;
}

dl {
  margin: 0;
}

dt {
  color: #5c6370;
  font-size: 0.875rem;
}

dd {
  margin: 0 0 8px;
}

.note {
  white-space: pre-line;
}
</style>
