<script setup lang="ts">
import { ElButton, ElMessage } from 'element-plus'
import { episodeRepository } from './storage'

const { saveFailed, retrySave } = episodeRepository

function retry() {
  if (retrySave()) ElMessage.success('已儲存')
}
</script>

<template>
  <div v-if="saveFailed" class="save-error" role="alert">
    <span>無法儲存到瀏覽器，重新整理後修改會消失。</span>
    <ElButton size="small" @click="retry">重試</ElButton>
  </div>
</template>

<style scoped>
.save-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px 12px;
  padding: 8px 16px;
  background: #fdecea;
  color: #8a1c13;
}
</style>
