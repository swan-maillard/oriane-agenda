<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'
import { computed } from 'vue'
import { paletteStyle } from '@/styles/palette'
import { COUNTER_META, counterLabel, type CounterKey } from './reviewModel'

const { kind, count, expanded, panelId } = defineProps<{
  kind: CounterKey
  count: number
  expanded: boolean
  panelId: string
}>()
defineEmits<{ toggle: [] }>()

const meta = computed(() => COUNTER_META[kind])
</script>

<template>
  <button
    type="button"
    class="review-counter"
    :class="{ 'is-expanded': expanded, 'is-zero': count === 0 }"
    :style="paletteStyle(meta.tone)"
    :aria-expanded="expanded"
    :aria-controls="panelId"
    @click="$emit('toggle')"
  >
    <span class="review-counter__head" aria-hidden="true">
      <component :is="meta.icon" :size="22" class="review-counter__icon" />
      <ChevronDown :size="18" class="review-counter__chevron" />
    </span>
    <span class="review-counter__count">{{ count }}</span>
    <span class="review-counter__label">{{ counterLabel(kind, count) }}</span>
  </button>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.review-counter {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: var(--space-1);
  justify-items: start;
  min-width: 0;
  min-height: 9rem;
  padding: var(--space-5) var(--space-6);
  border: var(--border-thin) solid var(--tone-line);
  border-radius: var(--radius-lg);
  background: var(--tone-bg);
  color: var(--color-text);
  text-align: start;
  box-shadow: var(--shadow-card);
  transition: box-shadow var(--duration-fast) var(--ease-out);

  // A phone keeps each label on one line.
  @media (max-width: bp.$sheet) {
    min-height: 7.5rem;
    padding: var(--space-4);
  }

  @media (max-width: bp.$phone-narrow) {
    padding: var(--space-3);
  }

  &:hover {
    box-shadow: var(--shadow-raised);
  }

  &.is-expanded {
    outline: var(--focus-width) solid var(--tone-ink);
    outline-offset: calc(var(--focus-width) * -1);
    box-shadow: var(--shadow-raised);
  }
}

.review-counter__head {
  display: flex;
  justify-content: space-between;
  justify-self: stretch;
}

.review-counter__icon {
  color: var(--tone-ink);
}

.review-counter__chevron {
  color: var(--color-text-muted);
  transition: transform var(--duration-fast) var(--ease-out);

  .is-expanded & {
    transform: rotate(180deg);
  }
}

.review-counter__count {
  align-self: end;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.1;

  .is-zero & {
    color: var(--color-text-muted);
  }
}

.review-counter__label {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;

  @media (max-width: bp.$phone-narrow) {
    font-size: var(--font-size-sm);
  }
}
</style>
