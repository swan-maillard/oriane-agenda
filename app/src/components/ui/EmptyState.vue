<script setup lang="ts">
import type { Component } from 'vue'

const { title, icon } = defineProps<{ title: string; icon?: Component }>()
defineSlots<{ default?(): unknown; action?(): unknown }>()
</script>

<template>
  <div class="empty-state">
    <span v-if="icon" class="empty-state__icon" aria-hidden="true">
      <component :is="icon" :size="24" />
    </span>
    <p class="empty-state__title">{{ title }}</p>
    <p v-if="$slots.default" class="empty-state__text"><slot /></p>
    <div v-if="$slots.action" class="empty-state__action"><slot name="action" /></div>
  </div>
</template>

<style scoped lang="scss">
.empty-state {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-10) var(--space-6);
  border: var(--border-thin) dashed var(--line-rose-petale);
  border-radius: var(--radius-xl);
  text-align: center;
}

.empty-state__icon {
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  margin-bottom: var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--pastel-rose-petale);
  color: var(--ink-primary);
}

.empty-state__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.empty-state__text {
  max-width: 32rem;
  color: var(--color-text-muted);
}

.empty-state__action {
  margin-top: var(--space-2);
}
</style>
