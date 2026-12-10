<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'
import { useId } from 'vue'
import CounterBadge from './CounterBadge.vue'

const {
  title,
  count,
  level = 3,
} = defineProps<{
  title: string
  count?: number
  level?: 2 | 3 | 4
}>()
const open = defineModel<boolean>('open', { default: false })
const panelId = useId()
</script>

<template>
  <section class="disclosure-section">
    <component :is="`h${level}`" class="disclosure-section__heading">
      <button
        type="button"
        class="disclosure-section__toggle"
        :aria-expanded="open"
        :aria-controls="panelId"
        @click="open = !open"
      >
        <ChevronRight class="disclosure-section__chevron" :size="18" aria-hidden="true" />
        <span>{{ title }}</span>
        <CounterBadge v-if="count !== undefined" :count="count" />
      </button>
    </component>
    <div :id="panelId" class="disclosure-section__panel" :class="{ 'is-open': open }">
      <div class="disclosure-section__inner"><slot /></div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.disclosure-section__heading {
  font-size: var(--font-size-md);
}

.disclosure-section__toggle {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: var(--control-height);
  padding: 0 var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  font-weight: var(--font-weight-bold);
  text-align: start;

  &:hover {
    background: var(--color-hover);
  }
}

.disclosure-section__chevron {
  flex: none;
  transition: rotate var(--duration-base) var(--ease-out);

  [aria-expanded='true'] > & {
    rotate: 90deg;
  }
}

.disclosure-section__panel {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows var(--duration-base) var(--ease-out),
    visibility var(--duration-base);

  &.is-open {
    grid-template-rows: 1fr;
    visibility: visible;
  }
}

.disclosure-section__inner {
  overflow: hidden;
  min-height: 0;
  // Without it, a folded nested section still stretched the page past the shell: the sticky
  // top bar and menu then scrolled away.
  contain: paint;

  .is-open > & {
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-8);
  }
}
</style>
