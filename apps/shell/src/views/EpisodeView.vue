<script setup lang="ts">
import { HOST_CONTEXT_KEY, type HostContext } from '@podcast-studio/contracts'
import { STEP_ORDER } from '@podcast-studio/contracts/host'
import { computed, provide } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { leaveGuards } from '../leave-guards'
import { getReminders, STATUS_LABELS, STEP_LABELS } from '../steps'
import { episodeRepository } from '../storage'
import NotFoundView from './NotFoundView.vue'

const props = defineProps<{ id: string }>()

const route = useRoute()
const api = episodeRepository.getApi(props.id)
const episode = computed(() => episodeRepository.find(props.id))

const reminders = computed(() => {
  const step = STEP_ORDER.find((name) => route.matched.some((record) => record.name === name))
  return episode.value && step ? getReminders(episode.value.steps, step) : []
})

if (api) {
  const host: HostContext = { api, registerLeaveGuard: leaveGuards.register }
  provide(HOST_CONTEXT_KEY, host)
}
</script>

<template>
  <NotFoundView v-if="!episode" message="找不到這一集" />
  <template v-else>
    <header>
      <p>{{ episode.number }}</p>
      <h1>{{ episode.title }}</h1>
      <nav aria-label="製作步驟">
        <RouterLink v-for="step in STEP_ORDER" :key="step" :to="`/episodes/${id}/${step}`">
          <span>{{ STEP_LABELS[step] }}</span>
          <small>{{ STATUS_LABELS[episode.steps[step].status] }}</small>
        </RouterLink>
      </nav>
    </header>
    <ul v-if="reminders.length > 0" class="reminders" aria-label="提醒">
      <li v-for="reminder in reminders" :key="reminder">{{ reminder }}</li>
    </ul>
    <RouterView v-slot="{ Component, route: current }">
      <component :is="Component" :key="current.path" />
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
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}

nav a {
  display: grid;
  gap: 2px;
  padding: 8px 12px;
  border: 1px solid #c4c9d1;
  border-radius: 8px;
  background: #fff;
  color: #1f2329;
  text-align: center;
  text-decoration: none;
}

nav a[aria-current='page'] {
  border-color: #1f2329;
  background: #1f2329;
  color: #fff;
}

.reminders {
  display: grid;
  gap: 4px;
  margin: 0 0 16px;
  padding: 12px 16px;
  border-radius: 8px;
  background: #fff4d6;
  color: #5f4300;
  list-style: none;
}
</style>
