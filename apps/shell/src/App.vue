<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <main>
    <RouterView v-slot="{ Component, route }">
      <component :is="Component" :key="String(route.params.id)" />
    </RouterView>
  </main>
</template>

<style>
body {
  margin: 0;
  background: #f5f6f8;
  color: #1f2329;
  font-family: system-ui, 'PingFang TC', 'Microsoft JhengHei', sans-serif;
}

main {
  max-width: 960px;
  margin: 0 auto;
  padding: 24px 16px;
}
</style>
