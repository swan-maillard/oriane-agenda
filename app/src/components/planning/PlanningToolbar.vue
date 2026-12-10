<script setup lang="ts">
import {
  addDays,
  formatDateRange,
  formatLongDate,
  formatMonthTitle,
  plural,
  type ISODate,
} from '@oriane/domain'
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  PanelRightClose,
  PanelRightOpen,
  Rows3,
} from 'lucide-vue-next'
import { computed } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import DateField from '@/components/ui/DateField.vue'
import IconButton from '@/components/ui/IconButton.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useDataStore } from '@/stores/data'
import { pickerDayInfo } from './offDays'
import { verticalRange, VIEW_OPTIONS, type PlanningView } from './planningRoute'

const { view, date, weekStart, today, reviewLink, panel, unplannedCount } = defineProps<{
  view: PlanningView
  date: ISODate
  weekStart: ISODate
  today: ISODate
  reviewLink: boolean
  /** Whether the side « À planifier » is open; null where it is a section (narrow screens). */
  panel: boolean | null
  /** Shown in the panel's toggle: the tasks without a date (§7.5). */
  unplannedCount: number
}>()
const emit = defineEmits<{
  view: [view: PlanningView]
  step: [direction: 1 | -1]
  today: []
  pick: [date: ISODate]
  compact: []
  panel: []
}>()

const data = useDataStore()
const capitalized = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** The arrows' names: « Jour précédent », « Semaine suivante », « Mois précédent »… */
const steps = computed(() => {
  if (view === 'day') return ['Jour précédent', 'Jour suivant'] as const
  if (view === 'month') return ['Mois précédent', 'Mois suivant'] as const
  return ['Semaine précédente', 'Semaine suivante'] as const
})
/** What the view shows, on the date button: the day, the workweek, the list's days, the month. */
const period = computed(() => {
  if (view === 'day') return capitalized(formatLongDate(date, today))
  if (view === 'month') return capitalized(formatMonthTitle(date))
  if (view === 'vertical') {
    const r = verticalRange(weekStart, today)
    return `Du ${formatDateRange(r.from, addDays(r.from, r.days - 1), today)}`
  }
  const last = addDays(weekStart, Math.max(1, ...data.settings.workdays) - 1)
  return `Semaine du ${formatDateRange(weekStart, last, today)}`
})
const picked = computed({
  get: () => date,
  set: (d: string | null) => d && emit('pick', d),
})
const viewModel = computed({ get: () => view, set: (v: PlanningView) => emit('view', v) })
</script>

<template>
  <div class="planning-toolbar">
    <div class="planning-toolbar__nav">
      <IconButton :icon="ChevronLeft" :label="steps[0]" @click="emit('step', -1)" />
      <AppButton variant="secondary" size="sm" @click="emit('today')">Aujourd’hui</AppButton>
      <IconButton :icon="ChevronRight" :label="steps[1]" @click="emit('step', 1)" />
      <DateField
        v-model="picked"
        class="planning-toolbar__date"
        :label="`${period}, aller à une autre date`"
        hide-label
        :display="period"
        :clearable="false"
        :today="today"
        :day-info="pickerDayInfo(data.calendar)"
      />
    </div>
    <p class="visually-hidden" aria-live="polite">{{ period }}</p>
    <div class="planning-toolbar__tools">
      <RouterLink v-if="reviewLink" class="planning-toolbar__review" to="/bilan">
        <ClipboardCheck :size="16" aria-hidden="true" />Bilan de la semaine
      </RouterLink>
      <IconButton
        :icon="Rows3"
        label="Mode compact"
        :pressed="data.settings.density === 'compact'"
        @click="emit('compact')"
      />
      <SegmentedControl v-model="viewModel" label="Vue" hide-label :options="VIEW_OPTIONS" />
      <AppButton
        v-if="panel !== null"
        class="planning-toolbar__panel"
        variant="secondary"
        size="sm"
        :icon="panel ? PanelRightClose : PanelRightOpen"
        :aria-expanded="panel"
        aria-controls="a-planifier-panneau"
        @click="emit('panel')"
      >
        À planifier
        <CounterBadge :count="unplannedCount" aria-hidden="true" />
        <span class="visually-hidden">({{ plural(unplannedCount, 'tâche') }})</span>
      </AppButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.planning-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  margin-block-end: var(--space-3);
}

.planning-toolbar__nav,
.planning-toolbar__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.planning-toolbar__tools {
  margin-inline-start: auto;
}

.planning-toolbar__panel[aria-expanded='true'] {
  border-color: var(--line-rose-bonbon);
  background: var(--color-primary);
}

.planning-toolbar__date {
  width: max-content;
  white-space: nowrap;
}

.planning-toolbar__review {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--ink-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
}
</style>
