import {
  addDays,
  addMonths,
  buildDay,
  buildVertical,
  buildWeek,
  leaveDeadlineWarnings,
  reviewShortcutVisible,
  startOfMonth,
  startOfWeek,
  todayIn,
  virtualOccurrences,
  type DayColumn,
  type ISODate,
  type Recurrence,
  type Slot,
  type Task,
  type WorkCalendar,
} from '@oriane/domain'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMediaQuery } from '@/components/shell/useMediaQuery'
import { useSettingsActions } from '@/composables/useEntityActions'
import { useDataStore } from '@/stores/data'
import { useFiltersStore } from '@/stores/filters'
import { buildMonth } from '@/components/calendar/monthModel'
import {
  anchorDate,
  dateParam,
  isBarePlanning,
  monthParam,
  resolveView,
  stepWorkday,
  verticalRange,
  viewLocation,
  type PlanningView,
} from './planningRoute'

/** The view last chosen with the switch, until the app closes; the start view comes first. */
const chosenView = ref<PlanningView | null>(null)

/** Adds the configured workdays the calendar takes off (holidays, leave) so they show as such. */
export function withOffDays(
  days: DayColumn[],
  weekStart: ISODate,
  workdays: number[],
  today: ISODate,
  dayInfo: (d: ISODate) => DayColumn['info'],
): DayColumn[] {
  const have = new Set(days.map((d) => d.date))
  const out = [...days]
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i)
    if (have.has(date) || !workdays.includes(i + 1)) continue
    out.push({
      date,
      info: dayInfo(date),
      isToday: date === today,
      slots: { morning: [], afternoon: [], none: [] },
      late: [],
      doneOn: [],
      count: 0,
    })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

/** The stored tasks plus the future occurrences of `[from, to]` not created yet (§6.7). */
export function withPreviews(
  tasks: readonly Task[],
  rules: readonly Recurrence[],
  from: ISODate,
  to: ISODate,
  today: ISODate,
  cal: WorkCalendar,
): Task[] {
  if (rules.length === 0) return [...tasks]
  return [...tasks, ...virtualOccurrences(rules, tasks, from, to, today, cal)]
}

/** State of the planning page: the URL says the view and the date; the store says the rest. */
export function usePlanning() {
  const route = useRoute()
  const router = useRouter()
  const data = useDataStore()
  const filters = useFiltersStore()
  const settings = useSettingsActions()
  const narrow = useMediaQuery('(max-width: 900px)')

  const now = ref(new Date())
  const clock = setInterval(() => (now.value = new Date()), 60_000)
  onBeforeUnmount(() => clearInterval(clock))

  const today = computed(() => todayIn(now.value))
  const view = computed<PlanningView>(() => {
    const chosen = isBarePlanning(route.name, route.query) ? chosenView.value : null
    return resolveView(route.name, route.query.vue, chosen ?? data.settings.startView, narrow.value)
  })
  const date = computed(() => {
    if (view.value === 'day') return dateParam(route.params.date, today.value)
    if (view.value === 'month') return monthParam(route.query.mois, today.value)
    return dateParam(route.query.semaine, today.value)
  })
  const weekStart = computed(() => startOfWeek(date.value))
  const cal = computed(() => data.calendar)
  const shown = (from: ISODate, to: ISODate) =>
    filters.apply(withPreviews(data.tasks, data.recurrences, from, to, today.value, cal.value))
  const tasks = computed(() => filters.apply(data.tasks))
  /** §9.8: not filtered, a deadline in a leave matters whatever the filters hide. */
  const leaveWarnings = computed(() =>
    leaveDeadlineWarnings(data.tasks, data.absences, today.value, cal.value),
  )

  const week = computed(() =>
    withOffDays(
      buildWeek(
        shown(weekStart.value, addDays(weekStart.value, 6)),
        weekStart.value,
        today.value,
        cal.value,
      ),
      weekStart.value,
      data.settings.workdays,
      today.value,
      cal.value.dayInfo,
    ),
  )
  const vertical = computed(() => {
    const r = verticalRange(weekStart.value, today.value)
    const list = shown(r.from, addDays(r.from, r.days - 1))
    return buildVertical(list, r.from, r.days, today.value, cal.value)
  })
  const day = computed(() =>
    buildDay(shown(date.value, date.value), date.value, today.value, cal.value),
  )
  const month = computed(() => {
    const from = startOfWeek(startOfMonth(date.value))
    return buildMonth(date.value, shown(from, addDays(from, 41)), today.value, cal.value, {
      mode: data.settings.colorMode,
      categories: data.categories,
    })
  })
  const reviewLink = computed(() =>
    reviewShortcutVisible(now.value, cal.value, data.settings.fridayReviewHour),
  )

  const location = (nextView: PlanningView, at: ISODate) =>
    viewLocation(nextView, at, resolveView(null, null, data.settings.startView, narrow.value))
  function go(nextView: PlanningView, at: ISODate) {
    void router.push(location(nextView, at))
  }
  /** §7.3 « Retour à la semaine » from the day view, « Retour au mois » when opened there. */
  const backLink = computed(() =>
    route.query.depuis === 'mois'
      ? { to: location('month', date.value), label: 'Retour au mois' }
      : { to: location('week', date.value), label: 'Retour à la semaine' },
  )

  return {
    view,
    date,
    today,
    weekStart,
    tasks,
    leaveWarnings,
    week,
    vertical,
    day,
    month,
    reviewLink,
    backLink,
    narrow,
    collapsed: computed(() => data.settings.collapsedSlots),
    toggleSlot(slot: Slot) {
      const list = data.settings.collapsedSlots
      settings.set({
        collapsedSlots: list.includes(slot) ? list.filter((s) => s !== slot) : [...list, slot],
      })
    },
    setView(v: PlanningView) {
      chosenView.value = v
      const keep = view.value === 'day' || view.value === 'month'
      go(v, keep ? date.value : anchorDate(weekStart.value, today.value))
    },
    step(direction: 1 | -1) {
      if (view.value === 'day') go('day', stepWorkday(date.value, direction, cal.value.isWorkday))
      else if (view.value === 'month') go('month', addMonths(startOfMonth(date.value), direction))
      else go(view.value, addDays(weekStart.value, 7 * direction))
    },
    pick: (d: ISODate) => go(view.value, d),
    goToday: () => go(view.value, today.value),
  }
}
