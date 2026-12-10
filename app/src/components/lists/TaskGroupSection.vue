<script setup lang="ts">
import { plural, type Task } from '@oriane/domain'
import { useId } from 'vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import { useProgressiveList } from '@/composables/useProgressiveList'
import ListTaskCard from './ListTaskCard.vue'

const props = defineProps<{
  title: string
  tasks: readonly Task[]
  /** Show each card's planned date (follow-ups); off when the heading already says the day. */
  showDate?: boolean
  /** Said in place of the list when the group is empty; without it the group is not shown. */
  empty?: string
  /** Muted line per task id (follow-ups). */
  notes?: ReadonlyMap<string, string>
  hideFollowChip?: boolean
  /** Done tasks in plain text with their completion time (page of done tasks). */
  completed?: boolean
  /** Cards side by side when there is room, each at least 30rem wide (follow-ups). */
  columns?: boolean
}>()
const headingId = useId()
const shown = useProgressiveList(() => props.tasks)
</script>

<template>
  <section v-if="tasks.length > 0 || empty" class="task-group" :aria-labelledby="headingId">
    <h2 :id="headingId" class="task-group__title">
      {{ title }}
      <CounterBadge :count="tasks.length" :label="plural(tasks.length, 'tâche')" />
    </h2>
    <p v-if="tasks.length === 0" class="task-group__empty">{{ empty }}</p>
    <ul v-else class="task-group__list" :class="{ 'task-group__list--columns': columns }">
      <li v-for="task in shown" :key="task.id">
        <ListTaskCard
          :task="task"
          :show-planned-date="showDate"
          :hide-follow-chip="hideFollowChip"
          :hide-priority="completed"
          :plain-done="completed"
          :show-completed-at="completed"
          :note="notes?.get(task.id)"
        />
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.task-group {
  display: grid;
  gap: var(--space-2);
}

.task-group__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.task-group__empty {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.task-group__list {
  display: grid;
  gap: var(--density-stack-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

// Cards of one row share its height, so their buttons line up.
.task-group__list--columns {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 30rem), 1fr));
  column-gap: var(--space-3);

  > li > :deep(.task-card) {
    height: 100%;
  }
}
</style>
