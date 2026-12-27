<script setup lang="ts">
import type { NewsInput } from '@podcast-studio/contracts'
import { ElButton, ElForm, ElFormItem, ElInput } from 'element-plus'
import { onMounted, reactive, ref, useTemplateRef, watch } from 'vue'
import { isSameNews, trimNews, validateNews, type NewsErrors } from './news-rules'

const props = defineProps<{ initial: NewsInput; saving: boolean }>()
const emit = defineEmits<{ save: [input: NewsInput]; cancel: [] }>()
const dirty = defineModel<boolean>('dirty', { required: true })

const form = reactive<NewsInput>({
  title: props.initial.title,
  claim: props.initial.claim,
  newsUrl: props.initial.newsUrl,
})
const errors = ref<NewsErrors>({})

const inputs = {
  title: useTemplateRef('titleInput'),
  claim: useTemplateRef('claimInput'),
  newsUrl: useTemplateRef('newsUrlInput'),
}

watch(form, () => {
  dirty.value = !isSameNews(form, props.initial)
})

onMounted(() => inputs.title.value?.focus())

function submit() {
  const input = trimNews(form)
  errors.value = validateNews(input)
  const firstInvalid = (['title', 'claim', 'newsUrl'] as const).find((field) => errors.value[field])
  if (firstInvalid) inputs[firstInvalid].value?.focus()
  else emit('save', input)
}
</script>

<template>
  <ElForm label-position="top" @submit.prevent="submit">
    <ElFormItem label="新聞標題" required :error="errors.title">
      <ElInput ref="titleInput" v-model="form.title" />
    </ElFormItem>
    <ElFormItem label="要查核的說法" required :error="errors.claim">
      <ElInput ref="claimInput" v-model="form.claim" type="textarea" :autosize="{ minRows: 3 }" />
    </ElFormItem>
    <ElFormItem label="新聞連結" :error="errors.newsUrl">
      <ElInput ref="newsUrlInput" v-model="form.newsUrl" inputmode="url" placeholder="https://" />
    </ElFormItem>
    <ElButton type="primary" native-type="submit" :disabled="saving">儲存</ElButton>
    <ElButton :disabled="saving" @click="emit('cancel')">取消</ElButton>
  </ElForm>
</template>
