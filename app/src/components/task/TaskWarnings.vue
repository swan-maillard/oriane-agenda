<script setup lang="ts">
import { TriangleAlert } from 'lucide-vue-next'
import AppButton from '@/components/ui/AppButton.vue'
import type { WarningLine } from './useTaskForm'

/** Inline, non-blocking date warnings (specs §9.3, 9.6, 9.7, 9.8). */
const { lines } = defineProps<{ lines: WarningLine[] }>()
defineEmits<{ pick: [date: string] }>()
</script>

<template>
  <ul v-if="lines.length > 0" class="task-warnings" role="status">
    <li v-for="line in lines" :key="line.text" class="task-warnings__line">
      <TriangleAlert class="task-warnings__icon" :size="16" aria-hidden="true" />
      <span>{{ line.text }}</span>
      <AppButton
        v-if="line.suggestion"
        class="task-warnings__action"
        variant="ghost"
        size="sm"
        @click="$emit('pick', line.suggestion.date)"
      >
        {{ line.suggestion.label }}
      </AppButton>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.task-warnings {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.task-warnings__line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
}

.task-warnings__icon {
  flex: none;
  color: var(--ink-jaune-vanille);
}

.task-warnings__action {
  margin-inline-start: auto;
}
</style>
