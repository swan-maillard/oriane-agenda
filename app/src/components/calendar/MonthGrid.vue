<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { addDays } from '@oriane/domain'
import MonthDayCell from './MonthDayCell.vue'
import { columnWidths, restColumns, type MonthDay } from './monthModel'

const { weeks, today, label } = defineProps<{
  weeks: MonthDay[][]
  today: string
  /** The month shown, e.g. « Décembre 2026 ». */
  label: string
}>()
const emit = defineEmits<{ shift: [months: number] }>()

const WEEKDAYS = [
  ['lun.', 'lundi'],
  ['mar.', 'mardi'],
  ['mer.', 'mercredi'],
  ['jeu.', 'jeudi'],
  ['ven.', 'vendredi'],
  ['sam.', 'samedi'],
  ['dim.', 'dimanche'],
] as const

const widths = computed(() => columnWidths(restColumns(weeks)))
const table = useTemplateRef<HTMLTableElement>('table')
const first = () => weeks[0]?.[0]?.date as string
const last = () => weeks[5]?.[6]?.date as string
const inGrid = (d: string) => d >= first() && d <= last()
const focused = ref(
  weeks.flat().find((d) => d.isToday)?.date ?? weeks.flat().find((d) => d.inMonth)?.date ?? first(),
)

// A new month keeps the roving stop inside the grid.
watch(
  () => first(),
  () => {
    if (!inGrid(focused.value)) {
      focused.value =
        weeks.flat().find((d) => d.isToday)?.date ??
        weeks.flat().find((d) => d.inMonth)?.date ??
        first()
    }
  },
)

async function moveTo(date: string) {
  focused.value = date
  await nextTick()
  table.value?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus()
}

function onKeydown(event: KeyboardEvent) {
  const d = focused.value
  const col = weeks.flat().findIndex((x) => x.date === d) % 7
  const target: Record<string, string> = {
    ArrowLeft: addDays(d, -1),
    ArrowRight: addDays(d, 1),
    ArrowUp: addDays(d, -7),
    ArrowDown: addDays(d, 7),
    Home: addDays(d, -col),
    End: addDays(d, 6 - col),
  }
  const next = target[event.key]
  if (next) {
    event.preventDefault()
    if (inGrid(next)) void moveTo(next)
  } else if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    emit('shift', event.key === 'PageUp' ? -1 : 1)
  }
}
</script>

<template>
  <table ref="table" class="month-grid" role="grid" :aria-label="label">
    <colgroup>
      <col v-for="(w, i) in widths" :key="i" :style="{ width: w }" />
    </colgroup>
    <thead>
      <tr>
        <th v-for="[short, long] in WEEKDAYS" :key="long" scope="col" :abbr="long">{{ short }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="week in weeks" :key="week[0]?.date">
        <td v-for="day in week" :key="day.date" role="gridcell" @keydown="onKeydown">
          <MonthDayCell
            :day="day"
            :today="today"
            :focused="day.date === focused"
            @focusin="focused = day.date"
          />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped lang="scss">
.month-grid {
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: var(--space-1);
  width: 100%;

  th {
    padding-bottom: var(--space-1);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
  }

  td {
    padding: 0;
    vertical-align: top;
  }
}
</style>
