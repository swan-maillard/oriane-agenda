<script setup lang="ts">
import type { TaskStatus } from '@/styles/palette'
import { STATUS } from './taskLabels'

const { status, showLabel = false } = defineProps<{ status: TaskStatus; showLabel?: boolean }>()
</script>

<template>
  <span class="status-icon">
    <component :is="STATUS[status].icon" :size="14" :stroke-width="2.25" aria-hidden="true" />
    <span :class="showLabel ? 'compact-hidden' : 'visually-hidden'">{{
      STATUS[status].label
    }}</span>
  </span>
</template>

<style scoped lang="scss">
.status-icon {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--tone-ink, var(--color-text-muted));
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);

  span {
    color: var(--color-text);
  }
}
</style>
