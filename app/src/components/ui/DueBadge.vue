<script setup lang="ts">
import { CalendarClock, CalendarX2, Clock, History } from 'lucide-vue-next'
import { computed } from 'vue'

const { kind, date } = defineProps<{
  kind: 'soon' | 'today' | 'overdue' | 'late-planned'
  /** Short date label: deadline for `soon`; planned day of a late task (« mardi ») for `late-planned`. */
  date?: string
}>()

const content = computed(() => {
  switch (kind) {
    case 'overdue':
      return { icon: CalendarX2, text: 'Date limite dépassée', short: date ?? 'dépassée' }
    case 'today':
      return { icon: Clock, text: "Limite aujourd'hui", short: "aujourd'hui" }
    case 'soon':
      return {
        icon: CalendarClock,
        text: date ? `Limite ${date}` : 'Limite proche',
        short: date ?? 'proche',
      }
    default:
      return {
        icon: History,
        text: date ? `En retard · prévue ${date}` : 'En retard',
        short: 'En retard',
      }
  }
})
</script>

<template>
  <span class="due-badge" :class="`due-badge--${kind}`" :title="content.text">
    <component :is="content.icon" :size="14" :stroke-width="2.25" aria-hidden="true" />
    <span class="compact-hidden">{{ content.text }}</span>
    <span class="compact-only" aria-hidden="true">{{ content.short }}</span>
  </span>
</template>

<style scoped lang="scss">
.due-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  max-width: 100%;
  min-height: var(--target-min);
  padding: 0 var(--density-badge-pad);
  border-radius: var(--radius-md);
  background: var(--color-surface-raised);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1.25;

  .compact-only {
    white-space: nowrap;
  }

  svg {
    flex: none;
    color: var(--ink-jaune-vanille);
  }

  &--overdue svg,
  &--today svg {
    color: var(--color-danger-ink);
  }

  &--late-planned {
    background: transparent;
    padding: 0;
    color: var(--color-text-muted);

    svg {
      color: var(--color-danger-ink);
    }
  }
}
</style>
