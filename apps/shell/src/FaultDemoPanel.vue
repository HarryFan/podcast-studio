<script setup lang="ts">
import type { StepId } from '@podcast-studio/contracts'
import { STEP_ORDER } from '@podcast-studio/contracts/host'
import { ElOption, ElSelect } from 'element-plus'
import { useRoute } from 'vue-router'
import { leaveGuards } from './leave-guards'
import { faultDemo } from './remotes'
import type { FaultMode } from './remotes/fault-demo'
import { STEP_LABELS } from './steps'

const MODE_LABELS: Record<FaultMode, string> = {
  normal: '正常',
  failed: '載入失敗',
  incompatible: '版本不合',
}

const route = useRoute()
const { modes } = faultDemo

async function change(step: StepId, mode: FaultMode) {
  // 正在看的子站會被換掉，要先問有沒有還沒儲存的內容。
  const isShown = route.matched.some(({ name }) => name === step)
  if (isShown && !(await leaveGuards.canLeave())) return
  modes[step] = mode
}
</script>

<template>
  <section class="panel" aria-label="容錯示範">
    <p>模擬子站出問題，看看其他步驟是不是照常能用。重新整理後會全部回到正常。</p>
    <div v-for="step in STEP_ORDER" :key="step" class="field">
      <span>{{ STEP_LABELS[step] }}</span>
      <ElSelect
        :model-value="modes[step]"
        :aria-label="`${STEP_LABELS[step]}的狀態`"
        @update:model-value="change(step, $event)"
      >
        <ElOption v-for="(label, mode) in MODE_LABELS" :key="mode" :value="mode" :label="label" />
      </ElSelect>
    </div>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  box-sizing: border-box;
  width: 100%;
  padding: 16px;
  border: 1px solid #d8dbe0;
  border-radius: 8px;
  background: #fff;
}

p {
  width: 100%;
  margin: 0;
  color: #5c6370;
}

.field {
  display: flex;
  align-items: center;
  gap: 8px;
}

.field span {
  min-width: 4em;
}

.field .el-select {
  width: 128px;
}
</style>
