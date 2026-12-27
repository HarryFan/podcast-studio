<script setup lang="ts">
import type { FactCheckResult } from '@podcast-studio/contracts'
import { ElButton, ElForm, ElFormItem, ElInput, ElRadio, ElRadioGroup } from 'element-plus'
import { nextTick, reactive, ref, useTemplateRef, watch } from 'vue'
import {
  dropStaleErrors,
  isRequired,
  isSameCheck,
  toCheckInput,
  trimCheck,
  validateCheck,
  type CheckErrors,
} from './check-rules'
import type { CheckOutcome } from './mock-checker'
import { VERDICTS } from './verdicts'

const props = defineProps<{
  initial: FactCheckResult | null
  outcome: CheckOutcome | null
  pending: boolean
  saving: boolean
}>()
const emit = defineEmits<{ confirm: [result: FactCheckResult]; cancel: [] }>()
const dirty = defineModel<boolean>('dirty', { required: true })

const messages: Record<CheckOutcome['type'], string> = {
  suggested: '示範資料，不是真的查核結果',
  failed: '查核失敗，請重試，或自己選擇結果。',
  'not-found': '找不到建議結果，請自己選擇結果。',
}

const form = reactive(toCheckInput(props.initial))
const errors = ref<CheckErrors>({})
const formElement = useTemplateRef('formElement')

watch(form, () => {
  dirty.value = !isSameCheck(form, toCheckInput(props.initial))
})

watch(
  () => form.verdict,
  (verdict) => {
    if (verdict) errors.value = dropStaleErrors(errors.value, verdict)
  },
)

watch(
  () => props.outcome,
  (outcome) => {
    if (outcome?.type !== 'suggested') return
    Object.assign(form, outcome.result)
    errors.value = {}
  },
)

async function submit() {
  if (props.pending) return
  const { verdict, ...rest } = trimCheck(form)
  errors.value = validateCheck({ verdict, ...rest })
  if (verdict && Object.keys(errors.value).length === 0) {
    emit('confirm', { verdict, ...rest })
    return
  }
  await nextTick()
  const root: HTMLElement | undefined = formElement.value?.$el
  root?.querySelector<HTMLElement>('.is-error input, .is-error textarea')?.focus()
}
</script>

<template>
  <ElForm ref="formElement" class="check-form" label-position="top" @submit.prevent="submit">
    <p class="message" role="status">{{ outcome ? messages[outcome.type] : '' }}</p>
    <ElFormItem label="查核結果" required :error="errors.verdict">
      <ElRadioGroup v-model="form.verdict" :disabled="pending">
        <ElRadio v-for="{ value, label } in VERDICTS" :key="value" :value="value">
          {{ label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem
      label="來源名稱"
      :required="isRequired('sourceName', form.verdict)"
      :error="errors.sourceName"
    >
      <ElInput v-model="form.sourceName" :disabled="pending" />
    </ElFormItem>
    <ElFormItem
      label="來源網址"
      :required="isRequired('sourceUrl', form.verdict)"
      :error="errors.sourceUrl"
    >
      <ElInput v-model="form.sourceUrl" inputmode="url" placeholder="https://" :disabled="pending" />
    </ElFormItem>
    <ElFormItem label="查核說明" :required="isRequired('note', form.verdict)" :error="errors.note">
      <ElInput
        v-model="form.note"
        type="textarea"
        :autosize="{ minRows: 2 }"
        :disabled="pending"
      />
    </ElFormItem>
    <ElButton type="primary" native-type="submit" :disabled="pending || saving">確認</ElButton>
    <ElButton :disabled="saving" @click="emit('cancel')">取消</ElButton>
  </ElForm>
</template>

<style scoped>
.check-form {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #d8dbe0;
}

.message {
  margin: 0;
}

.message:not(:empty) {
  margin-bottom: 12px;
}
</style>
