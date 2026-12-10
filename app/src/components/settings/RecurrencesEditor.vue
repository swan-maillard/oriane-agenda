<script setup lang="ts">
import type { Recurrence } from '@oriane/domain'
import { computed } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useToasts } from '@/components/ui/useToasts'
import { FREQUENCY_OPTIONS } from '@/components/task/recurrenceForm'
import { dateWords } from '@/components/task/taskText'
import { useRecurrenceActions } from '@/composables/useEntityActions'
import { useDataStore } from '@/stores/data'

/** §7.14 / §8.3: every repetition still running, paused or not, with resume/pause and stop. */
const data = useDataStore()
const actions = useRecurrenceActions()
const toasts = useToasts()
const today = computed(() => data.ctx().today)
const rules = computed(() =>
  data.recurrences
    .filter((r) => r.endDate === null || r.endDate >= today.value)
    .sort((a, b) => a.template.title.localeCompare(b.template.title, 'fr')),
)

const frequency = (r: Recurrence) =>
  FREQUENCY_OPTIONS.find((o) => o.value === r.frequency)?.label ?? ''
const day = (iso: string) => dateWords(iso, today.value).slice(3)
/** A resumed rule keeps its closed span (`pausedUntil` in the past): not paused any more. */
const paused = (r: Recurrence) =>
  r.pausedFrom !== null && (r.pausedUntil === null || r.pausedUntil >= today.value)
function status(r: Recurrence): string {
  if (!r.pausedFrom) return ''
  const until = r.pausedUntil ? ` jusqu'au ${day(r.pausedUntil)}` : ''
  return `Suspendue à partir du ${day(r.pausedFrom)}${until}`
}

function stop(rule: Recurrence) {
  actions.upsert({ ...rule, endDate: today.value })
  toasts.push({ message: 'Répétition arrêtée.', onAction: () => actions.upsert({ ...rule }) })
}
</script>

<template>
  <div class="recurrences">
    <p v-if="rules.length === 0" class="recurrences__empty">Aucune tâche répétée.</p>
    <ul v-else class="recurrences__list">
      <li v-for="r in rules" :key="r.id" class="recurrences__row">
        <span class="recurrences__text">
          <strong>{{ r.template.title }}</strong>
          <span>{{ frequency(r) }}</span>
          <span v-if="paused(r)">{{ status(r) }}</span>
        </span>
        <span class="recurrences__actions">
          <AppButton
            v-if="paused(r)"
            size="sm"
            variant="secondary"
            :aria-label="`Reprendre la répétition : ${r.template.title}`"
            @click="actions.resume(r.id)"
          >
            Reprendre
          </AppButton>
          <AppButton
            v-else
            size="sm"
            variant="secondary"
            :aria-label="`Suspendre la répétition : ${r.template.title}`"
            @click="actions.pause(r.id, today, null)"
          >
            Suspendre
          </AppButton>
          <AppButton
            size="sm"
            variant="ghost"
            :aria-label="`Arrêter la répétition : ${r.template.title}`"
            @click="stop(r)"
          >
            Arrêter
          </AppButton>
        </span>
      </li>
    </ul>
  </div>
</template>

<style scoped lang="scss">
.recurrences {
  width: 100%;
}

.recurrences__empty {
  margin: 0;
  color: var(--color-text-muted);
}

.recurrences__list {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.recurrences__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
}

.recurrences__text {
  display: grid;
  min-width: 0;
  overflow-wrap: break-word;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);

  strong {
    color: var(--color-text);
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-medium);
  }
}

.recurrences__actions {
  display: flex;
  gap: var(--space-2);
}
</style>
