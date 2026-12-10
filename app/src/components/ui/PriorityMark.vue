<script setup lang="ts">
import type { TaskPriority } from '@/styles/palette'
import { PRIORITY } from './taskLabels'

const { priority, showLabel = false } = defineProps<{
  priority: TaskPriority
  showLabel?: boolean
}>()
</script>

<template>
  <span class="priority-mark" :class="`priority-mark--${priority}`">
    <component :is="PRIORITY[priority].icon" :size="14" :stroke-width="2.5" aria-hidden="true" />
    <span :class="{ 'visually-hidden': !showLabel }"
      >Priorité {{ PRIORITY[priority].label.toLowerCase() }}</span
    >
  </span>
</template>

<style scoped lang="scss">
.priority-mark {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);

  &--urgent {
    color: var(--ink-primary);
  }
}
</style>
