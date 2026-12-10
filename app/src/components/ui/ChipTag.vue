<script setup lang="ts">
import { paletteStyle, type PaletteKey } from '@/styles/palette'

const { name, color } = defineProps<{ name: string; color: PaletteKey }>()
</script>

<template>
  <span class="chip-tag" :style="paletteStyle(color)">
    <span class="chip-tag__dot" aria-hidden="true" />
    <span class="chip-tag__name">{{ name }}</span>
  </span>
</template>

<style scoped lang="scss">
.chip-tag {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  max-width: 100%;
  padding: 0 var(--space-2);
  border: var(--border-thin) solid var(--tone-line);
  border-radius: var(--radius-pill);
  background: var(--tone-bg);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1.5rem;
}

.chip-tag__dot {
  flex: none;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: var(--radius-pill);
  background: var(--tone-ink);
}

.chip-tag__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
