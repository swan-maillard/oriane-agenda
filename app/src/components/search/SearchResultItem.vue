<script setup lang="ts">
import { computed } from 'vue'
import {
  dateOfInstant,
  formatLongDate,
  formatShortDate,
  isDueOverdue,
  isPlanningOverdue,
  normalizeText,
  type Category,
  type Task,
} from '@oriane/domain'
import ChipTag from '@/components/ui/ChipTag.vue'
import DueBadge from '@/components/ui/DueBadge.vue'
import PriorityMark from '@/components/ui/PriorityMark.vue'
import StatusIcon from '@/components/ui/StatusIcon.vue'
import { paletteStyle } from '@/styles/palette'
import HighlightedText from './HighlightedText.vue'
import { excerpt } from './highlight'

const { task, query, category, today } = defineProps<{
  task: Task
  query: string
  category: Category | null
  today: string
}>()
defineEmits<{ open: [] }>()

const words = computed(() => normalizeText(query).split(' ').filter(Boolean))
const inText = (text: string) => words.value.some((w) => normalizeText(text).includes(w))
// The match is in a comment or the history when the title, description and category miss it.
const hidden = computed(
  () =>
    words.value.length > 0 && ![task.title, task.description, category?.name ?? ''].some(inText),
)
// Same late cues as the cards (never for a done task or one in the trash).
const dueLate = computed(() => isDueOverdue(task, today))
const planLate = computed(() => isPlanningOverdue(task, today))
const when = computed(() => {
  if (planLate.value) return ''
  if (task.status === 'done' && task.completedAt)
    return `Terminée le ${formatLongDate(dateOfInstant(task.completedAt), today)}`
  return task.plannedDate ? `Prévue le ${formatLongDate(task.plannedDate, today)}` : 'Sans date'
})
</script>

<template>
  <li class="result">
    <button
      type="button"
      class="result__open"
      :class="{ 'result__open--plain': !category, 'result__open--late': dueLate || planLate }"
      :style="category ? paletteStyle(category.color) : undefined"
      data-search-result
      @click="$emit('open')"
    >
      <span class="result__title">
        <StatusIcon :status="task.status" />
        <HighlightedText :text="task.title" :query="query" />
      </span>
      <span v-if="task.description" class="result__excerpt">
        <HighlightedText :text="excerpt(task.description, query)" :query="query" />
      </span>
      <span v-if="hidden" class="result__excerpt">Trouvée dans un commentaire ou l'historique</span>
      <span class="result__meta">
        <ChipTag v-if="category" :name="category.name" :color="category.color" />
        <DueBadge
          v-if="planLate && task.plannedDate"
          kind="late-planned"
          :date="formatShortDate(task.plannedDate)"
        />
        <span v-if="when">{{ when }}</span>
        <DueBadge v-if="dueLate" kind="overdue" />
        <PriorityMark
          v-if="task.priority !== 'moderate'"
          class="result__priority"
          :priority="task.priority"
        />
      </span>
    </button>
  </li>
</template>

<style scoped lang="scss">
.result {
  list-style: none;
}

.result__open {
  position: relative;
  display: grid;
  gap: var(--space-1);
  width: 100%;
  height: 100%;
  align-content: start;
  padding: var(--space-3) var(--space-4);
  border: var(--border-thin) solid var(--tone-line);
  border-radius: var(--radius-lg);
  background: var(--tone-bg);
  box-shadow: var(--shadow-card);
  text-align: start;
  transition: box-shadow var(--duration-fast) var(--ease-out);

  &:hover {
    box-shadow: var(--shadow-raised);
  }

  &--plain {
    border-color: var(--line-neutre);
    background: var(--color-surface-raised);
  }

  &--late {
    border-color: var(--color-danger-line);
    box-shadow: 0 0 0 1px var(--color-danger-line);
  }
}

.result__priority {
  margin-inline-start: auto;
}

.result__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-weight: var(--font-weight-medium);
}

.result__excerpt {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.result__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
