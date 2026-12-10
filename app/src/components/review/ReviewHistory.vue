<script setup lang="ts">
import type { ISODate } from '@oriane/domain'
import { useId } from 'vue'
import { weekRange, type CounterKey, type PastWeek } from './reviewModel'

const { weeks, workdays, today } = defineProps<{
  weeks: PastWeek[]
  workdays: readonly number[]
  today: ISODate
}>()
const emit = defineEmits<{ go: [weekStart: ISODate] }>()
const titleId = useId()

const COLUMNS: { key: CounterKey; label: string }[] = [
  { key: 'completed', label: 'Terminées' },
  { key: 'followUps', label: 'Suivis' },
  { key: 'postponed', label: 'Reportées' },
  { key: 'late', label: 'En retard' },
]
</script>

<template>
  <section class="review-history" :aria-labelledby="titleId">
    <h2 :id="titleId" class="review-history__title">Semaines précédentes</h2>
    <table class="review-history__table">
      <thead>
        <tr>
          <th scope="col"><span class="visually-hidden">Semaine</span></th>
          <th v-for="c in COLUMNS" :key="c.key" scope="col">{{ c.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="w in weeks" :key="w.weekStart">
          <th scope="row">
            <button type="button" class="review-history__week" @click="emit('go', w.weekStart)">
              {{ weekRange(w.weekStart, workdays, today) }}
            </button>
          </th>
          <td
            v-for="c in COLUMNS"
            :key="c.key"
            :class="{ 'review-history__zero': w.counts[c.key] === 0 }"
          >
            {{ w.counts[c.key] }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.review-history {
  display: grid;
  gap: var(--space-2);
  max-width: 44rem;

  // A phone keeps the arrows to reach past weeks.
  @media (max-width: bp.$sheet) {
    display: none;
  }
}

.review-history__title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.review-history__zero {
  color: var(--color-text-muted);
}

.review-history__table {
  border-collapse: collapse;
  width: 100%;
  font-size: var(--font-size-sm);

  th,
  td {
    padding: var(--space-1) var(--space-2);
    border-bottom: var(--border-thin) solid var(--color-hairline);
    text-align: end;
    font-variant-numeric: tabular-nums;
  }

  thead th {
    color: var(--color-text-muted);
    font-weight: var(--font-weight-medium);
  }

  tbody th {
    padding-inline-start: 0;
    text-align: start;
    font-weight: var(--font-weight-regular);
  }
}

.review-history__week {
  min-height: var(--target-min);
  padding: 0 var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--ink-primary);
  text-align: start;
  text-decoration: underline;
  text-underline-offset: 0.15em;

  &:hover {
    background: var(--color-hover);
  }
}
</style>
