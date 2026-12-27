<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { episodeRepository } from '../storage'

const { episodes } = episodeRepository
</script>

<template>
  <h1>集數列表</h1>
  <ul>
    <li v-for="episode in episodes" :key="episode.id">
      <RouterLink :to="`/episodes/${episode.id}/fact-check`">
        {{ episode.number }}　{{ episode.title }}
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
h1 {
  font-size: 1.5rem;
}

ul {
  display: grid;
  gap: 12px;
  padding: 0;
  list-style: none;
}

a {
  display: block;
  padding: 16px;
  border: 1px solid #d8dbe0;
  border-radius: 8px;
  background: #fff;
  color: inherit;
}
</style>
