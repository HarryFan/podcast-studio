<script setup lang="ts">
import type { Verdict } from '@podcast-studio/contracts'
import { ElTag } from 'element-plus'
import { useHostContext } from './host-context'
import { useNewsStore } from './news-store'

const verdictTags: Record<Verdict, { label: string; type: 'success' | 'warning' | 'danger' | 'info' }> = {
  true: { label: '正確', type: 'success' },
  'partly-true': { label: '部分正確', type: 'warning' },
  false: { label: '錯誤', type: 'danger' },
  insufficient: { label: '證據不足', type: 'info' },
}

const { api } = useHostContext()
const store = useNewsStore()

store.load(api)
</script>

<template>
  <section class="fact-check">
    <h2>新聞清單</h2>
    <p v-if="store.news.length === 0">這一集還沒有新聞。</p>
    <ol v-else>
      <li v-for="item in store.news" :key="item.id">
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
        <p>{{ item.claim }}</p>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.fact-check ol {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.fact-check li {
  padding: 16px;
  border: 1px solid #d8dbe0;
  border-radius: 8px;
  background: #fff;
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

.fact-check li p {
  margin: 8px 0 0;
}
</style>
