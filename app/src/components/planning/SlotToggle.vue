<script setup lang="ts">
import { plural } from '@oriane/domain'
import { ChevronDown } from 'lucide-vue-next'
import CounterBadge from '@/components/ui/CounterBadge.vue'

/**
 * A half-day label that folds its row; folded, it says how many tasks it hides (§7.2).
 * An empty row has nothing to fold: a plain label, its row stays open as a drop zone.
 */
const { foldable = true, count } = defineProps<{
  label: string
  expanded: boolean
  count: number
  foldable?: boolean
}>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <button
    v-if="foldable && count > 0"
    type="button"
    class="slot-toggle"
    :aria-expanded="expanded"
    @click="$emit('toggle')"
  >
    <ChevronDown class="slot-toggle__chevron" :size="16" aria-hidden="true" />
    <span>{{ label }}</span>
    <CounterBadge v-if="!expanded" :count="count" :label="plural(count, 'tâche')" />
  </button>
  <span v-else class="slot-toggle slot-toggle--static">
    <span class="slot-toggle__chevron" aria-hidden="true" />
    <span>{{ label }}</span>
  </span>
</template>

<style scoped lang="scss">
.slot-toggle {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--target-min);
  padding: 0 var(--space-1);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: start;
  white-space: nowrap;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);

  &:not(&--static):hover {
    background: var(--color-hover);
    color: var(--color-text);
  }
}

.slot-toggle__chevron {
  flex: none;
  inline-size: var(--space-4);
  transition: rotate var(--duration-fast) var(--ease-out);

  [aria-expanded='false'] > & {
    rotate: -90deg;
  }
}
</style>
