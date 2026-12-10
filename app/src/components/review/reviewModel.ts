import {
  addDays,
  dateOfInstant,
  diffDays,
  formatLongDate,
  isReschedule,
  startOfWeek,
  weekReview,
  type ISODate,
  type Task,
  type TaskEvent,
} from '@oriane/domain'
import { AlarmClock, CalendarArrowUp, CircleCheckBig, Eye } from 'lucide-vue-next'
import type { Component } from 'vue'
import type { PaletteKey } from '@/styles/palette'

export type CounterKey = 'completed' | 'followUps' | 'postponed' | 'late'

export interface ReviewItem {
  key: string
  taskId: string
  title: string
  /** « Relance effectuée · lundi 7 décembre », « Terminée mardi 8 décembre »; empty when late. */
  note: string
}

export interface Counter {
  key: CounterKey
  count: number
  items: ReviewItem[]
}

const ACTION_LABEL: Record<string, string> = {
  reminder_done: 'Relance effectuée',
  check_done: 'Vérification effectuée',
}

/**
 * Events to fetch for a week and the `back` weeks before it: from the earliest Monday to its
 * Sunday, or to today when it is closed.
 */
export function eventsRange(
  weekStart: ISODate,
  today: ISODate,
  back = 0,
): { from: ISODate; to: ISODate } {
  const end = addDays(startOfWeek(weekStart), 6)
  return { from: addDays(startOfWeek(weekStart), -7 * back), to: end > today ? end : today }
}

const dayOfMonth = (d: ISODate) => (Number(d.slice(8)) === 1 ? '1er' : String(Number(d.slice(8))))
const monthName = (d: ISODate) =>
  new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }).format(
    new Date(`${d}T12:00:00Z`),
  )

/** « Semaine du 7 au 11 décembre »: Monday to the last worked day, year only when not today's. */
export function weekRange(weekStart: ISODate, workdays: readonly number[], today: ISODate): string {
  const start = startOfWeek(weekStart)
  const end = addDays(start, Math.max(1, ...workdays.filter((d) => d >= 1 && d <= 7)) - 1)
  const year = end.slice(0, 4) !== today.slice(0, 4) ? ` ${end.slice(0, 4)}` : ''
  const from =
    start.slice(5, 7) === end.slice(5, 7)
      ? dayOfMonth(start)
      : `${dayOfMonth(start)} ${monthName(start)}`
  return `Semaine du ${from} au ${dayOfMonth(end)} ${monthName(end)}${year}`
}

/** « Cette semaine », « La semaine dernière », « Il y a 3 semaines ». */
export function weekDistance(weekStart: ISODate, current: ISODate): string {
  const weeks = Math.round(diffDays(startOfWeek(weekStart), startOfWeek(current)) / 7)
  if (weeks <= 0) return 'Cette semaine'
  return weeks === 1 ? 'La semaine dernière' : `Il y a ${weeks} semaines`
}

/** Each counter's wording, icon and pastel, shared by its tile and its open list. */
export const COUNTER_META: Record<
  CounterKey,
  { one: string; many: string; icon: Component; tone: PaletteKey }
> = {
  completed: {
    one: 'tâche terminée',
    many: 'tâches terminées',
    icon: CircleCheckBig,
    tone: 'vert-menthe',
  },
  followUps: { one: 'suivi effectué', many: 'suivis effectués', icon: Eye, tone: 'lilas' },
  postponed: {
    one: 'tâche reportée',
    many: 'tâches reportées',
    icon: CalendarArrowUp,
    tone: 'orange-abricot',
  },
  late: { one: 'tâche en retard', many: 'tâches en retard', icon: AlarmClock, tone: 'rose-bonbon' },
}

/** « tâche terminée » for 0 or 1, « tâches terminées » beyond. */
export const counterLabel = (key: CounterKey, count: number): string =>
  count < 2 ? COUNTER_META[key].one : COUNTER_META[key].many

export interface PastWeek {
  weekStart: ISODate
  counts: Record<CounterKey, number>
}

/** The `n` weeks before `weekStart`, newest first, with their four numbers. */
export function pastWeeks(
  weekStart: ISODate,
  events: readonly TaskEvent[],
  tasks: readonly Task[],
  today: ISODate,
  n = 4,
): PastWeek[] {
  return Array.from({ length: n }, (_, i) => {
    const start = addDays(startOfWeek(weekStart), -7 * (i + 1))
    const counts = Object.fromEntries(
      buildCounters(start, events, tasks, today).map((c) => [c.key, c.count]),
    ) as Record<CounterKey, number>
    return { weekStart: start, counts }
  })
}

/** The four counters of §7.13, each with the tasks or actions behind its number. */
export function buildCounters(
  weekStart: ISODate,
  events: readonly TaskEvent[],
  tasks: readonly Task[],
  today: ISODate,
): Counter[] {
  const review = weekReview(weekStart, events, tasks, today)
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const start = startOfWeek(weekStart)
  const end = addDays(start, 6)
  const byTask = new Map<string, TaskEvent[]>()
  for (const e of events) {
    if (e.undone) continue
    const list = byTask.get(e.taskId)
    if (list) list.push(e)
    else byTask.set(e.taskId, [e])
  }
  /** Dates of the task's events matching `keep` in the week, oldest first. */
  const datesOf = (id: string, keep: (e: TaskEvent) => boolean): ISODate[] =>
    (byTask.get(id) ?? [])
      .filter(keep)
      .map((e) => dateOfInstant(e.at))
      .filter((d) => d >= start && d <= end)
      .sort()
  const forTasks = (ids: string[], note: (id: string) => string = () => ''): ReviewItem[] =>
    ids.flatMap((id) => {
      const task = byId.get(id)
      return task ? [{ key: id, taskId: id, title: task.title, note: note(id) }] : []
    })
  const day = (d: ISODate | undefined) => (d ? formatLongDate(d, today) : '')
  const completedNote = (id: string) =>
    `Terminée ${day(datesOf(id, (e) => e.type === 'completed').at(-1))}`
  const postponedNote = (id: string) => {
    const dates = datesOf(id, isReschedule)
    const last = day(dates.at(-1))
    return dates.length > 1
      ? `Reportée ${dates.length} fois, dernière fois ${last}`
      : `Reportée ${last}`
  }
  const actions: ReviewItem[] = review.followUps.map((e) => ({
    key: e.id,
    taskId: e.taskId,
    title:
      typeof e.data.titleAtEvent === 'string'
        ? e.data.titleAtEvent
        : (byId.get(e.taskId)?.title ?? 'Tâche supprimée'),
    note: `${ACTION_LABEL[e.type] ?? 'Suivi'} · ${formatLongDate(dateOfInstant(e.at), today)}`,
  }))
  const completed = forTasks(review.completed, completedNote)
  const postponed = forTasks(review.postponed, postponedNote)
  const late = forTasks(review.late)
  return [
    { key: 'completed', count: review.completed.length, items: completed },
    { key: 'followUps', count: review.followUps.length, items: actions },
    { key: 'postponed', count: review.postponed.length, items: postponed },
    { key: 'late', count: review.late.length, items: late },
  ]
}
