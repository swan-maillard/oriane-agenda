<script setup lang="ts">
import { CalendarOff, History } from 'lucide-vue-next'
import { computed } from 'vue'
import { formatLongDate } from '@oriane/domain'
import EmptyState from '@/components/ui/EmptyState.vue'
import { monthDayLink } from '@/components/planning/planningRoute'
import PriorityMark from '@/components/ui/PriorityMark.vue'
import StatusIcon from '@/components/ui/StatusIcon.vue'
import { paletteStyle } from '@/styles/palette'
import { offPeriods, type MonthDay, type OffPeriod } from './monthModel'

const { weeks, today } = defineProps<{ weeks: MonthDay[][]; today: string }>()

type Entry =
  { key: string; day: MonthDay; period?: never } | { key: string; period: OffPeriod; day?: never }

// The phone shows the days worth reading (with tasks, or a holiday); a leave is one line at its start.
const entries = computed<Entry[]>(() => {
  const inMonth = weeks.flat().filter((d) => d.inMonth)
  const periods = offPeriods(weeks.flat()).filter(
    (p) => p.endDate >= (inMonth[0]?.date ?? '') && p.startDate <= (inMonth.at(-1)?.date ?? ''),
  )
  const out: Entry[] = []
  for (const day of inMonth) {
    // A leave begun last month is announced on the 1st.
    const p = periods.find(
      (x) => x.startDate === day.date || (day === inMonth[0] && x.startDate < day.date),
    )
    if (p) out.push({ key: `off-${p.startDate}`, period: p })
    if (day.chips.length > 0 || day.info.kind === 'holiday') out.push({ key: day.date, day })
  }
  return out
})

const range = (p: OffPeriod) =>
  p.startDate === p.endDate
    ? formatLongDate(p.startDate, today)
    : `du ${formatLongDate(p.startDate, today)} au ${formatLongDate(p.endDate, today)}`
</script>

<template>
  <EmptyState v-if="entries.length === 0" title="Rien de prévu ce mois-ci">
    Les tâches datées apparaissent ici, jour par jour.
  </EmptyState>
  <ol v-else class="agenda">
    <li v-for="entry in entries" :key="entry.key">
      <p v-if="entry.period" class="agenda__off">
        <CalendarOff :size="16" aria-hidden="true" />
        <span>
          <strong>{{ entry.period.label }}</strong>
          {{ range(entry.period) }}
        </span>
      </p>
      <RouterLink
        v-else-if="entry.day"
        :to="monthDayLink(entry.day.date)"
        class="agenda__day"
        :class="{ 'agenda__day--today': entry.day.isToday }"
        :aria-current="entry.day.isToday ? 'date' : undefined"
      >
        <span class="agenda__date">
          {{ formatLongDate(entry.day.date, today) }}
          <span v-if="entry.day.info.kind === 'holiday'" class="agenda__note">
            {{ entry.day.info.label }}
          </span>
        </span>
        <ul v-if="entry.day.chips.length > 0" class="agenda__chips">
          <li
            v-for="chip in entry.day.chips"
            :key="chip.id"
            class="agenda__chip"
            :style="paletteStyle(chip.colorKey)"
          >
            <History v-if="chip.late" class="agenda__late" :size="14" aria-hidden="true" />
            <span v-if="chip.late" class="visually-hidden">En retard :</span>
            <StatusIcon :status="chip.status" />
            <span>{{ chip.title }}</span>
            <PriorityMark v-if="chip.priority !== 'moderate'" :priority="chip.priority" />
          </li>
        </ul>
      </RouterLink>
    </li>
  </ol>
</template>

<style scoped lang="scss">
.agenda {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.agenda__day {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border: var(--border-thin) solid var(--color-hairline);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: inherit;
  text-decoration: none;

  &--today {
    border-color: var(--ink-primary);
  }
}

.agenda__off {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-pill);
  background: var(--pastel-lilas);
  font-size: var(--font-size-sm);

  svg {
    flex: none;
  }

  strong {
    margin-inline-end: var(--space-1);
    font-weight: var(--font-weight-bold);
  }
}

.agenda__date {
  font-weight: var(--font-weight-bold);
}

.agenda__note {
  margin-inline-start: var(--space-2);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-regular);
  font-size: var(--font-size-sm);
}

.agenda__chips {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.agenda__chip {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border: var(--border-thin) solid var(--tone-line);
  border-radius: var(--radius-sm);
  background: var(--tone-bg);
  color: var(--color-text);
  font-size: var(--font-size-sm);
}

.agenda__late {
  flex: none;
  color: var(--color-danger-ink);
}
</style>
