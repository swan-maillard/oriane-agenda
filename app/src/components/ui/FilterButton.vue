<script setup lang="ts">
import { ListFilter } from 'lucide-vue-next'

const { active = false, expanded } = defineProps<{ active?: boolean; expanded?: boolean }>()
defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <button
    type="button"
    class="filter-button"
    :aria-expanded="expanded"
    @click="$emit('click', $event)"
  >
    <ListFilter :size="18" aria-hidden="true" />
    <span class="filter-button__label">Filtres</span>
    <span v-if="active" class="filter-button__dot" aria-hidden="true" />
    <span v-if="active" class="visually-hidden">, actifs</span>
  </button>
</template>

<style scoped lang="scss">
.filter-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--control-height);
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  font-weight: var(--font-weight-medium);

  &:hover,
  &[aria-expanded='true'] {
    background: var(--color-hover);
  }
}

.filter-button__dot {
  position: absolute;
  inset-block-start: var(--space-2);
  inset-inline-start: calc(var(--space-3) + 0.875rem);
  width: 0.5rem;
  height: 0.5rem;
  border: 1.5px solid var(--color-background);
  border-radius: var(--radius-pill);
  background: var(--ink-primary);
}
</style>
