<script setup lang="ts">
import type { Component } from 'vue'

const {
  icon,
  label,
  size = 'md',
  tooltip = 'below',
  pressed,
} = defineProps<{
  icon: Component
  /** Accessible name, also shown as tooltip. */
  label: string
  size?: 'sm' | 'md'
  tooltip?: 'below' | 'end' | 'none'
  pressed?: boolean
}>()

defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <button
    type="button"
    class="icon-button"
    :class="`icon-button--${size}`"
    :data-tooltip="tooltip === 'none' ? undefined : label"
    :data-tooltip-side="tooltip === 'end' ? 'end' : undefined"
    :aria-label="label"
    :aria-pressed="pressed"
    @click="$emit('click', $event)"
  >
    <component :is="icon" :size="size === 'sm' ? 16 : 20" aria-hidden="true" />
  </button>
</template>

<style scoped lang="scss">
.icon-button {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  width: var(--control-height);
  height: var(--control-height);
  padding: 0;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-text);
  transition: background-color var(--duration-fast) var(--ease-out);

  &:hover {
    background: var(--color-hover);
  }

  &:active,
  &[aria-pressed='true'] {
    background: var(--color-pressed);
  }

  &--sm {
    width: var(--target-min);
    height: var(--target-min);

    // Invisible hit-area extension to 32 px without visible spacing.
    &::before {
      content: '';
      position: absolute;
      inset: calc(var(--space-1) * -1);
    }
  }
}

@media (forced-colors: active) {
  .icon-button[aria-pressed='true'] {
    outline: 2px solid Highlight;
  }
}
</style>
