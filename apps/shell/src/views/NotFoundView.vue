<script setup lang="ts">
import { RouterLink } from 'vue-router'

defineProps<{ message: string }>()
</script>

<template>
  <section>
    <h1>{{ message }}</h1>
    <RouterLink to="/">回到集數列表</RouterLink>
  </section>
</template>

<style scoped>
section {
  padding: 48px 16px;
  text-align: center;
}

h1 {
  font-size: 1.5rem;
}
</style>
