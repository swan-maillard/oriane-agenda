<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import IconButton from './IconButton.vue'
import {
  addDays,
  addMonths,
  formatLong,
  formatMonth,
  monthGrid,
  weekdayIndex,
  type DayInfo,
} from './calendarDates'

const { selected, today, dayInfo } = defineProps<{
  selected: string | null
  today: string
  dayInfo?: (date: string) => DayInfo
}>()
const emit = defineEmits<{ select: [date: string]; cancel: [] }>()

const WEEKDAYS = [
  ['lun.', 'lundi'],
  ['mar.', 'mardi'],
  ['mer.', 'mercredi'],
  ['jeu.', 'jeudi'],
  ['ven.', 'vendredi'],
  ['sam.', 'samedi'],
  ['dim.', 'dimanche'],
] as const

const focused = ref(selected ?? today)
const monthId = useId()
const grid = useTemplateRef<HTMLTableElement>('grid')
const weeks = computed(() => monthGrid(focused.value))

function info(date: string): DayInfo {
  return dayInfo?.(date) ?? (weekdayIndex(date) >= 5 ? { kind: 'weekend', label: '' } : null)
}

function nameOf(date: string): string {
  const extra = info(date)?.label
  return extra ? `${formatLong(date, today)}, ${extra}` : formatLong(date, today)
}

async function moveTo(date: string) {
  focused.value = date
  await nextTick()
  grid.value?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus()
}

function onKeydown(event: KeyboardEvent) {
  const d = focused.value
  const moves: Record<string, () => string> = {
    ArrowLeft: () => addDays(d, -1),
    ArrowRight: () => addDays(d, 1),
    ArrowUp: () => addDays(d, -7),
    ArrowDown: () => addDays(d, 7),
    Home: () => addDays(d, -weekdayIndex(d)),
    End: () => addDays(d, 6 - weekdayIndex(d)),
    PageUp: () => addMonths(d, event.shiftKey ? -12 : -1),
    PageDown: () => addMonths(d, event.shiftKey ? 12 : 1),
  }
  const move = moves[event.key]
  if (move) {
    event.preventDefault()
    void moveTo(move())
  } else if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    emit('cancel')
  }
}

defineExpose({ focusCurrent: () => moveTo(focused.value) })
</script>

<template>
  <div class="calendar-grid">
    <div class="calendar-grid__head">
      <IconButton
        :icon="ChevronLeft"
        label="Mois précédent"
        tooltip="none"
        @click="focused = addMonths(focused, -1)"
      />
      <p :id="monthId" class="calendar-grid__month" aria-live="polite">
        {{ formatMonth(focused) }}
      </p>
      <IconButton
        :icon="ChevronRight"
        label="Mois suivant"
        tooltip="none"
        @click="focused = addMonths(focused, 1)"
      />
    </div>
    <table ref="grid" class="calendar-grid__table" role="grid" :aria-labelledby="monthId">
      <thead>
        <tr>
          <th v-for="[short, long] in WEEKDAYS" :key="long" scope="col" :abbr="long">
            {{ short }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="week in weeks" :key="week[0]">
          <td v-for="date in week" :key="date">
            <button
              type="button"
              class="calendar-grid__day"
              :class="[
                info(date) && `calendar-grid__day--${info(date)?.kind}`,
                { 'calendar-grid__day--outside': date.slice(0, 7) !== focused.slice(0, 7) },
              ]"
              :data-date="date"
              :tabindex="date === focused ? 0 : -1"
              :aria-label="nameOf(date)"
              :aria-pressed="date === selected"
              :aria-current="date === today ? 'date' : undefined"
              @click="emit('select', date)"
              @keydown="onKeydown"
            >
              {{ Number(date.slice(8)) }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped lang="scss">
.calendar-grid__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-2);
}

.calendar-grid__month {
  font-weight: var(--font-weight-bold);
}

.calendar-grid__table {
  border-collapse: collapse;
  width: 100%;

  th {
    padding-bottom: var(--space-1);
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-medium);
  }

  td {
    padding: 1px;
    text-align: center;
  }
}

.calendar-grid__day {
  position: relative;
  width: 2.25rem;
  height: 2.25rem;
  border: var(--border-thin) solid transparent;
  border-radius: var(--radius-pill);
  background: transparent;
  font-variant-numeric: tabular-nums;

  &:hover {
    background: var(--color-hover);
  }

  &--weekend {
    color: var(--color-text-muted);
  }

  &--holiday {
    background: var(--pastel-orange-abricot);
  }

  &--leave {
    background: var(--pastel-lilas);
  }

  &--outside {
    color: var(--color-text-muted);
  }

  &[aria-current='date'] {
    border-color: var(--ink-primary);
    font-weight: var(--font-weight-bold);
  }

  &[aria-pressed='true'] {
    background: var(--color-primary);
    font-weight: var(--font-weight-bold);
  }
}

@media (forced-colors: active) {
  .calendar-grid__day[aria-pressed='true'] {
    background: Highlight;
    color: HighlightText;
  }
}
</style>
