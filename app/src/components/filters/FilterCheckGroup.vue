<script setup lang="ts" generic="T extends string">
import CheckboxField from '@/components/ui/CheckboxField.vue'

const { legend, options, selected } = defineProps<{
  legend: string
  options: { value: T; label: string }[]
  selected: readonly T[]
}>()
defineEmits<{ toggle: [value: T, on: boolean] }>()
</script>

<template>
  <fieldset class="filter-group">
    <legend class="filter-group__legend">{{ legend }}</legend>
    <CheckboxField
      v-for="option in options"
      :key="option.value"
      :label="option.label"
      :model-value="selected.includes(option.value)"
      @update:model-value="$emit('toggle', option.value, $event)"
    />
  </fieldset>
</template>

<style scoped lang="scss">
.filter-group {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.filter-group__legend {
  margin-bottom: var(--space-1);
  padding: 0;
  font-weight: var(--font-weight-bold);
}
</style>
