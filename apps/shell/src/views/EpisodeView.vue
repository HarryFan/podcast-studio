<script setup lang="ts">
import { HOST_CONTEXT_KEY, type HostContext } from '@podcast-studio/contracts'
import { STEP_ORDER } from '@podcast-studio/contracts/host'
import { computed, provide } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { STEP_LABELS } from '../steps'
import { episodeRepository } from '../storage'

const props = defineProps<{ id: string }>()

const api = episodeRepository.getApi(props.id)
const episode = computed(() => episodeRepository.find(props.id))

if (api) {
  // 離開檢查跟工作台外框一起做（T-06），現在的子站還沒有需要攔下的內容。
  const host: HostContext = { api, registerLeaveGuard: () => () => {} }
  provide(HOST_CONTEXT_KEY, host)
}
</script>

<template>
  <p v-if="!episode">找不到這一集</p>
  <template v-else>
    <header>
      <p>{{ episode.number }}</p>
      <h1>{{ episode.title }}</h1>
      <nav aria-label="製作步驟">
        <RouterLink v-for="step in STEP_ORDER" :key="step" :to="`/episodes/${id}/${step}`">
          {{ STEP_LABELS[step] }}
        </RouterLink>
      </nav>
    </header>
    <RouterView v-slot="{ Component, route }">
      <component :is="Component" :key="route.path" />
    </RouterView>
  </template>
</template>

<style scoped>
header p {
  margin: 0;
  color: #5c6370;
}

header h1 {
  margin: 4px 0 16px;
  font-size: 1.5rem;
}

nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 24px;
}

nav a {
  padding: 8px 16px;
  border: 1px solid #c4c9d1;
  border-radius: 999px;
  background: #fff;
  color: #1f2329;
  text-decoration: none;
}

nav a[aria-current='page'] {
  border-color: #1f2329;
  background: #1f2329;
  color: #fff;
}
</style>
