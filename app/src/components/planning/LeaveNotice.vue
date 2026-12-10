<script setup lang="ts">
import type { ISODate, LeaveDeadlineWarning } from '@oriane/domain'
import { TriangleAlert } from 'lucide-vue-next'
import { dateWords } from '@/components/task/taskText'
import { useTaskSheet } from '@/composables/useTaskSheet'
import { leaveNoticeText } from './leaveNotice'

/** Discreet lines above the planning: due dates inside a coming leave (specs §9.8). */
const { warnings, today } = defineProps<{ warnings: LeaveDeadlineWarning[]; today: ISODate }>()
const sheet = useTaskSheet()
</script>

<template>
  <ul v-if="warnings.length > 0" class="leave-notice" role="status">
    <li v-for="w in warnings" :key="w.absence.id" class="leave-notice__item">
      <TriangleAlert class="leave-notice__icon" :size="16" aria-hidden="true" />
      <span>{{ leaveNoticeText(w, today) }}</span>
      <button
        v-for="task in w.tasks"
        :key="task.id"
        type="button"
        class="leave-notice__task"
        @click="sheet.openTask(task.id)"
      >
        {{ task.title }} ({{ dateWords(task.dueDate as ISODate, today).slice(3) }})
      </button>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.leave-notice {
  display: grid;
  gap: var(--space-1);
  margin: 0 0 var(--space-3);
  padding: 0;
  list-style: none;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.leave-notice__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
}

.leave-notice__icon {
  flex: none;
  color: var(--ink-jaune-vanille);
}

.leave-notice__task {
  padding: 0;
  border: 0;
  background: none;
  color: var(--ink-primary);
  font: inherit;
  font-weight: var(--font-weight-medium);
  text-decoration: underline;
  text-align: start;
  overflow-wrap: break-word;
  cursor: pointer;
}
</style>
