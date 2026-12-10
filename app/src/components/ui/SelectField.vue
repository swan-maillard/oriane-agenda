<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'
import { useId } from 'vue'
import FieldFrame from './FieldFrame.vue'

const { label, options, hint, error } = defineProps<{
  label: string
  options: { value: string; label: string }[]
  hint?: string
  error?: string
}>()

const model = defineModel<string>({ default: '' })
const id = useId()
</script>

<template>
  <FieldFrame :id="id" v-slot="{ describedBy, invalid }" :label="label" :hint="hint" :error="error">
    <div class="select-field">
      <select
        :id="id"
        v-model="model"
        class="field-control select-field__control"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
      >
        <option v-for="option in options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
      <ChevronDown class="select-field__chevron" :size="18" aria-hidden="true" />
    </div>
  </FieldFrame>
</template>

<style scoped lang="scss">
.select-field {
  position: relative;
}

.select-field__control {
  appearance: none;
  padding-inline-end: var(--space-10);
}

.select-field__chevron {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-end: var(--space-3);
  translate: 0 -50%;
  pointer-events: none;
}
</style>
