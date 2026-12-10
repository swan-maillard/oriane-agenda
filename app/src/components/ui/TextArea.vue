<script setup lang="ts">
import { useId } from 'vue'
import FieldFrame from './FieldFrame.vue'

const {
  label,
  hint,
  error,
  rows = 3,
  required = false,
} = defineProps<{
  label: string
  hint?: string
  error?: string
  rows?: number
  required?: boolean
}>()

const model = defineModel<string>({ default: '' })
const id = useId()
</script>

<template>
  <FieldFrame
    :id="id"
    v-slot="{ describedBy, invalid }"
    :label="label"
    :hint="hint"
    :error="error"
    :required="required"
  >
    <textarea
      :id="id"
      v-model="model"
      class="field-control text-area"
      :rows="rows"
      :aria-describedby="describedBy"
      :aria-invalid="invalid"
    />
  </FieldFrame>
</template>

<style scoped lang="scss">
.text-area {
  resize: vertical;
  line-height: var(--line-height-base);
}
</style>
