<script setup lang="ts">
const { count, label } = defineProps<{
  count: number
  /** Accessible wording, e.g. « 3 tâches » ; the number alone is read otherwise. */
  label?: string
}>()
</script>

<template>
  <span class="counter-badge">
    <span :aria-hidden="label ? 'true' : undefined">{{ count }}</span>
    <span v-if="label" class="visually-hidden">{{ label }}</span>
  </span>
</template>

<style scoped lang="scss">
.counter-badge {
  display: inline-grid;
  place-items: center;
  min-width: 1.5rem;
  height: 1.375rem;
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--color-pressed);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
}
</style>
