<script setup lang="ts">
import { LoaderCircle } from 'lucide-vue-next'
import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

const {
  variant = 'primary',
  size = 'md',
  type = 'button',
  icon,
  loading = false,
  block = false,
  to,
} = defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  type?: 'button' | 'submit' | 'reset'
  icon?: Component
  loading?: boolean
  block?: boolean
  /** Navigates instead of acting: rendered as a link with the button's look. */
  to?: RouteLocationRaw
}>()

defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <RouterLink
    v-if="to"
    :to="to"
    class="app-button"
    :class="[`app-button--${variant}`, `app-button--${size}`, { 'app-button--block': block }]"
  >
    <component :is="icon" v-if="icon" :size="18" aria-hidden="true" />
    <span class="app-button__label"><slot /></span>
  </RouterLink>
  <!-- A busy button stays enabled (never `disabled`), it only announces aria-busy. -->
  <button
    v-else
    :type="type"
    class="app-button"
    :class="[`app-button--${variant}`, `app-button--${size}`, { 'app-button--block': block }]"
    :aria-busy="loading || undefined"
    @click="loading ? $event.preventDefault() : $emit('click', $event)"
  >
    <LoaderCircle v-if="loading" class="app-button__spinner" :size="18" aria-hidden="true" />
    <component :is="icon" v-else-if="icon" :size="18" aria-hidden="true" />
    <span class="app-button__label"><slot /></span>
  </button>
</template>

<style scoped lang="scss">
.app-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--control-height);
  padding: 0 var(--space-4);
  border: var(--border-thin) solid transparent;
  border-radius: var(--radius-pill);
  background: transparent;
  color: inherit;
  font-weight: var(--font-weight-medium);
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);

  &--sm {
    min-height: var(--control-height-sm);
    padding: 0 var(--space-3);
    font-size: var(--font-size-sm);
  }

  &--block {
    width: 100%;
  }

  &--primary {
    background: var(--color-primary);

    &:hover {
      background: var(--color-primary-hover);
    }

    &:active {
      background: var(--color-primary-pressed);
    }
  }

  &--secondary {
    border-color: var(--line-rose-bonbon);
    background: var(--color-surface-raised);

    &:hover {
      border-color: var(--ink-rose-petale);
      background: var(--pastel-rose-petale);
    }
  }

  &--ghost {
    &:hover {
      background: var(--color-hover);
    }

    &:active {
      background: var(--color-pressed);
    }
  }

  &--danger {
    background: var(--color-danger-soft);

    &:hover {
      border-color: var(--color-danger-line);
    }
  }

  &[aria-busy='true'] {
    cursor: progress;
  }
}

.app-button__spinner {
  animation: spin 900ms linear infinite;
}

@keyframes spin {
  to {
    rotate: 360deg;
  }
}

@media (forced-colors: active) {
  .app-button {
    border-color: ButtonText;
  }
}
</style>
