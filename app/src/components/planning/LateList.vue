<script setup lang="ts">
import { plural, type ISODate, type PlacedTask } from '@oriane/domain'
import { History } from 'lucide-vue-next'
import { computed } from 'vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import { useProgressiveList } from '@/composables/useProgressiveList'
import PlannedCard from './PlannedCard.vue'
import { LATE_LABEL } from './slots'

/**
 * « En retard » (§6.4, §7.3): the cards carried onto a day, oldest first, framed under their own
 * title and count; not a drop target.
 */
const {
  items,
  date,
  label,
  layout = 'stack',
} = defineProps<{
  items: readonly PlacedTask[]
  date: ISODate
  /** Accessible name of the group, e.g. « jeudi 10 décembre, en retard à reprendre ». */
  label: string
  layout?: 'stack' | 'wrap'
}>()
const tasks = computed(() => items.map((p) => p.task))
const shown = useProgressiveList(() => items)
</script>

<template>
  <div class="late-list" role="group" :aria-label="label">
    <p class="late-list__head">
      <History class="late-list__icon" :size="16" aria-hidden="true" />
      <span>{{ LATE_LABEL }}</span>
      <CounterBadge :count="items.length" :label="plural(items.length, 'tâche')" />
    </p>
    <div class="late-list__cards" :class="`late-list__cards--${layout}`">
      <PlannedCard
        v-for="p in shown"
        :key="p.task.id"
        :task="p.task"
        :place="{ date, slot: p.task.slot }"
        :list="tasks"
        :due="p.due"
        :origin-date="p.originDate"
        in-late-group
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.late-list {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-1);
  border: var(--border-thin) solid var(--color-danger-line);
  border-radius: var(--radius-md);
}

.late-list__head {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-width: 0;
  padding-inline: var(--space-1);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
}

.late-list__icon {
  flex: none;
  color: var(--color-danger-ink);
}

.late-list__cards {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  &--wrap {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
    align-items: stretch; // cards of one line share its height
  }
}
</style>
