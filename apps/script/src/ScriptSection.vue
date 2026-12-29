<script setup lang="ts">
import { ElInput } from 'element-plus'
import { useId } from 'vue'
import { formatCount } from './script-rules'

defineProps<{ label: string; text: string }>()
const emit = defineEmits<{ edit: [text: string] }>()

const id = useId()
</script>

<template>
  <section class="section">
    <div class="editor">
      <label :for="id">{{ label }}</label>
      <!-- 用輸入法選字時，ElInput 會等選完字才送出內容。 -->
      <ElInput
        :id="id"
        :model-value="text"
        type="textarea"
        :autosize="{ minRows: 4 }"
        :aria-describedby="`${id}-count`"
        @update:model-value="emit('edit', $event)"
      />
      <p :id="`${id}-count`" class="count">{{ formatCount(text) }}</p>
    </div>
    <slot />
  </section>
</template>

<style scoped>
.section {
  display: grid;
  gap: 12px 24px;
  padding: 16px;
  border: 1px solid #d8dbe0;
  border-radius: 8px;
  background: #fff;
}

@media (min-width: 768px) {
  .section {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  }
}

.editor {
  min-width: 0;
}

label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.editor :deep(textarea) {
  line-height: 1.8;
}

.count {
  margin: 4px 0 0;
  color: #5c6370;
  font-size: 0.875rem;
  text-align: right;
}
</style>
