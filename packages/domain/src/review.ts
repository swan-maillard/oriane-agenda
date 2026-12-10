import type { WorkCalendar } from './calendar'
import { addDays, dateOfInstant, startOfWeek, timeIn, todayIn } from './dates'
import type { ISODate, Task, TaskEvent, Uuid } from './model'
import { isLate } from './task-state'

export interface WeekReview {
  weekStart: ISODate
  /** Distinct tasks with a `completed` event in the week (completed, reopened, completed → 1). */
  completed: Uuid[]
  /** Each « Relance effectuée » and « Vérification effectuée » counts. */
  followUps: TaskEvent[]
  /** Distinct tasks moved (report) or re-planned from one date to another in the week. */
  postponed: Uuid[]
  /** Active tasks late (planned or due date past): now this week, at closure for a past week. */
  late: Uuid[]
}

/** Events of the week, by their Paris calendar date, undone ones left out (§9.14). */
function eventsOfWeek(events: readonly TaskEvent[], weekStart: ISODate): TaskEvent[] {
  const end = addDays(weekStart, 6)
  return events.filter((e) => {
    if (e.undone) return false
    const d = dateOfInstant(e.at)
    return d >= weekStart && d <= end
  })
}

type PlanChange = { from?: { plannedDate?: ISODate | null }; to?: { plannedDate?: ISODate | null } }

/** A report, or a re-planning from one date to another (a first planning is not counted). */
export function isReschedule(e: TaskEvent): boolean {
  if (e.type === 'postponed') return true
  if (e.type !== 'planned_changed') return false
  const d = e.data as PlanChange
  const from = d.from?.plannedDate ?? null
  return from !== null && from !== (d.to?.plannedDate ?? null)
}

const distinct = (ids: Uuid[]): Uuid[] => [...new Set(ids)]

/** §7.13, §9.17, §12.10 the four counters of a week. */
export function weekReview(
  weekStart: ISODate,
  events: readonly TaskEvent[],
  tasks: readonly Task[],
  today: ISODate,
): WeekReview {
  const start = startOfWeek(weekStart)
  const week = eventsOfWeek(events, start)
  const current = startOfWeek(today)
  let late: Uuid[] = []
  if (start === current) late = tasks.filter((t) => isLate(t, today)).map((t) => t.id)
  else if (start < current) late = lateAt(tasks, events, addDays(start, 6))
  return {
    weekStart: start,
    completed: distinct(week.filter((e) => e.type === 'completed').map((e) => e.taskId)),
    followUps: week.filter((e) => e.type === 'reminder_done' || e.type === 'check_done'),
    postponed: distinct(week.filter(isReschedule).map((e) => e.taskId)),
    late,
  }
}

type ReplayState = Pick<Task, 'status' | 'plannedDate' | 'dueDate' | 'deletedAt'>
const REPLAYED = ['status', 'plannedDate', 'dueDate', 'deletedAt'] as const

/**
 * Tasks late at the end of day `asOf` (Paris), rebuilt by undoing, newest first, every
 * non-undone event after that day with its `data.from` (§9.17: the situation at the week's
 * closure). Needs every event of these tasks since `asOf`.
 */
export function lateAt(
  tasks: readonly Task[],
  events: readonly TaskEvent[],
  asOf: ISODate,
): Uuid[] {
  const after = new Map<Uuid, TaskEvent[]>()
  events.forEach((e) => {
    if (e.undone || dateOfInstant(e.at) <= asOf) return
    after.set(e.taskId, [...(after.get(e.taskId) ?? []), e])
  })
  const out: Uuid[] = []
  for (const task of tasks) {
    if (dateOfInstant(task.createdAt) > asOf) continue
    const later = (after.get(task.id) ?? [])
      .map((e, i) => ({ e, i }))
      .sort((a, b) => b.e.at.localeCompare(a.e.at) || b.i - a.i)
    const state: ReplayState = {
      status: task.status,
      plannedDate: task.plannedDate,
      dueDate: task.dueDate,
      deletedAt: task.deletedAt,
    }
    for (const { e } of later) {
      const from = (e.data as { from?: Partial<ReplayState> }).from ?? {}
      for (const key of REPLAYED) {
        if (key in from) (state as Record<string, unknown>)[key] = from[key]
      }
    }
    const active = state.status !== 'done' && state.deletedAt === null
    const past = (d: ISODate | null) => d !== null && d <= asOf
    if (active && (past(state.plannedDate) || past(state.dueDate))) out.push(task.id)
  }
  return out
}

/** §7.13, §12.11: the discreet review link shows on the week's last workday from the set hour. */
export function reviewShortcutVisible(
  now: Date,
  cal: WorkCalendar,
  fridayReviewHour: number,
): boolean {
  const today = todayIn(now)
  return cal.lastWorkdayOfWeek(startOfWeek(today)) === today && timeIn(now).hour >= fridayReviewHour
}
