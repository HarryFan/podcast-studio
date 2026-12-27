<script setup lang="ts">
import { ElButton } from 'element-plus'
import { FONT_SIZE_STEP } from './prompter-rules'
import { usePrompterStore } from './prompter-store'

const store = usePrompterStore()
</script>

<template>
  <div class="font-size" role="group" aria-label="字級">
    <ElButton aria-label="縮小字級" @click="store.changeFontSize(-FONT_SIZE_STEP)">－</ElButton>
    <span>{{ store.fontSize }}px</span>
    <ElButton aria-label="放大字級" @click="store.changeFontSize(FONT_SIZE_STEP)">＋</ElButton>
  </div>
</template>

<style scoped>
.font-size {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

span {
  min-width: 3em;
  text-align: center;
}
</style>
