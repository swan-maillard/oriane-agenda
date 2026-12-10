import {
  addDays,
  isISODate,
  startOfMonth,
  startOfWeek,
  type ISODate,
  type Settings,
} from '@oriane/domain'
import type { LocationQuery, RouteLocationRaw } from 'vue-router'

export type PlanningView = 'week' | 'day' | 'vertical' | 'month'

export const VIEW_OPTIONS: { value: PlanningView; label: string }[] = [
  { value: 'week', label: 'Semaine' },
  { value: 'day', label: 'Jour' },
  { value: 'vertical', label: 'Verticale' },
  { value: 'month', label: 'Mois' },
]

const QUERY_VIEW: Partial<Record<string, PlanningView>> = {
  semaine: 'week',
  liste: 'vertical',
  mois: 'month',
}
const VIEW_QUERY = { week: 'semaine', vertical: 'liste', month: 'mois' } as const

function first(value: unknown): string | undefined {
  const v = Array.isArray(value) ? value[0] : value
  return typeof v === 'string' ? v : undefined
}

/** A valid `YYYY-MM-DD` from the URL, or `fallback`. */
export function dateParam(value: unknown, fallback: ISODate): ISODate {
  const v = first(value)
  return v && isISODate(v) ? v : fallback
}

/** The date of the month view: today in the current month, else the 1st of `?mois=YYYY-MM`. */
export function monthParam(value: unknown, today: ISODate): ISODate {
  const v = first(value)
  const start = v && isISODate(`${v}-01`) ? `${v}-01` : startOfMonth(today)
  return start === startOfMonth(today) ? today : start
}

/** The view shown: the URL first, then the start view, the list under ~900 px. */
export function resolveView(
  routeName: unknown,
  queryView: unknown,
  startView: Settings['startView'],
  narrow: boolean,
): PlanningView {
  if (routeName === 'jour') return 'day'
  const asked = QUERY_VIEW[first(queryView) ?? '']
  if (asked) return asked
  if (startView === 'day' || startView === 'month') return startView
  return startView === 'vertical' || narrow ? 'vertical' : 'week'
}

/** `/` with nothing in the URL: the planning as she left it, else the start view. */
export function isBarePlanning(routeName: unknown, query: LocationQuery): boolean {
  return routeName === 'planning' && !query.vue && !query.semaine && !query.mois
}

/** Where a view lives, for the date shown; `?vue=` only when it differs from the default. */
export function viewLocation(
  view: PlanningView,
  date: ISODate,
  defaultView: PlanningView,
): RouteLocationRaw {
  if (view === 'day') return { name: 'jour', params: { date } }
  const query: Record<string, string> =
    view === 'month' ? { mois: date.slice(0, 7) } : { semaine: startOfWeek(date) }
  if (view !== defaultView) query.vue = VIEW_QUERY[view]
  return { path: '/', query }
}

/** A day opened from the month: its back link leads to the month, not the week. */
export function monthDayLink(date: ISODate): RouteLocationRaw {
  return { name: 'jour', params: { date }, query: { depuis: 'mois' } }
}

/** `/calendrier`, the former screen: the month view, on `?date=` or `?mois=` when given. */
export function calendarRedirect(query: LocationQuery): RouteLocationRaw {
  const date = first(query.date)
  const month = date && isISODate(date) ? date.slice(0, 7) : first(query.mois)
  const out: Record<string, string> = { vue: 'mois' }
  if (month && /^\d{4}-\d{2}$/.test(month)) out.mois = month
  return { path: '/', query: out }
}

/** The date a view switch keeps: today when it falls in the shown week, else its Monday. */
export function anchorDate(weekStart: ISODate, today: ISODate): ISODate {
  return startOfWeek(today) === weekStart ? today : weekStart
}

/** §7.4 the list starts today in the current week, else on the week's Monday; 7 days. */
export function verticalRange(weekStart: ISODate, today: ISODate): { from: ISODate; days: number } {
  return { from: startOfWeek(today) === weekStart ? today : weekStart, days: 7 }
}

/** Previous or next day that `isWorkday`, at most two weeks away. */
export function stepWorkday(
  date: ISODate,
  direction: 1 | -1,
  isWorkday: (d: ISODate) => boolean,
): ISODate {
  for (let i = 1; i <= 14; i++) {
    const d = addDays(date, i * direction)
    if (isWorkday(d)) return d
  }
  return addDays(date, direction)
}
