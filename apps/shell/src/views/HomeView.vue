<script setup lang="ts">
import { STEP_ORDER } from '@podcast-studio/contracts/host'
import { RouterLink } from 'vue-router'
import { STATUS_LABELS, STEP_LABELS } from '../steps'
import { episodeRepository } from '../storage'

const { episodes } = episodeRepository
</script>

<template>
  <h1>集數列表</h1>
  <ul class="episodes">
    <li v-for="episode in episodes" :key="episode.id">
      <RouterLink :to="`/episodes/${episode.id}`">
        <span class="number">{{ episode.number }}</span>
        <h2>{{ episode.title }}</h2>
        <ul class="steps">
          <li v-for="step in STEP_ORDER" :key="step">
            {{ STEP_LABELS[step] }}：{{ STATUS_LABELS[episode.steps[step].status] }}
          </li>
        </ul>
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
h1 {
  margin: 0 0 16px;
  font-size: 1.5rem;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.episodes {
  display: grid;
  gap: 12px;
}

a {
  display: block;
  padding: 16px;
  border: 1px solid #d8dbe0;
  border-radius: 8px;
  background: #fff;
  color: inherit;
  text-decoration: none;
}

a:hover {
  border-color: #1f2329;
}

.number,
.steps {
  color: #5c6370;
}

h2 {
  margin: 4px 0 8px;
  font-size: 1.125rem;
}

.steps {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
}
</style>
