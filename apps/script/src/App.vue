<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <p class="notice" role="status">單獨執行，使用 mock 資料</p>
  <main>
    <RouterView />
  </main>
</template>

<style>
body {
  margin: 0;
  background: #f5f6f8;
  color: #1f2329;
  font-family: system-ui, 'PingFang TC', 'Microsoft JhengHei', sans-serif;
}

.notice {
  margin: 0;
  padding: 8px 16px;
  background: #1f2329;
  color: #fff;
}

main {
  max-width: 960px;
  margin: 0 auto;
  padding: 16px;
}
</style>
