import type { DayInfo, WorkCalendar } from './calendar'
import type { Absence, ISODate, Task, TaskStatus } from './model'
import { isActive } from './task-state'

export type PlanningWarning =
  | { code: 'follow_without_date' }
  | { code: 'past_date'; date: ISODate }
  | { code: 'after_due'; date: ISODate; dueDate: ISODate }
  | { code: 'non_working_day'; date: ISODate; day: DayInfo; suggestion: ISODate }

/**
 * Checks to show before saving a date choice. All but `follow_without_date` can be confirmed:
 * the app never moves a date silently (§9.3, §9.6, §9.7). §9.2 blocks until a date is chosen.
 */
export function planningWarnings(
  input: { status: TaskStatus; plannedDate: ISODate | null; dueDate: ISODate | null },
  today: ISODate,
  cal: WorkCalendar,
): PlanningWarning[] {
  const out: PlanningWarning[] = []
  const date = input.plannedDate
  if (date === null) {
    if (input.status === 'follow') out.push({ code: 'follow_without_date' })
    return out
  }
  if (date < today) out.push({ code: 'past_date', date })
  if (input.dueDate !== null && date > input.dueDate)
    out.push({ code: 'after_due', date, dueDate: input.dueDate })
  const day = cal.dayInfo(date)
  if (day.kind !== 'workday') {
    out.push({ code: 'non_working_day', date, day, suggestion: cal.workdayOnOrAfter(date) })
  }
  return out
}

export interface LeaveDeadlineWarning {
  absence: Absence
  tasks: Task[]
}

/**
 * §9.8: before a leave or absence that starts within the next 5 workdays, the active tasks whose
 * due date falls inside it (inclusive), by due date.
 */
export function leaveDeadlineWarnings(
  tasks: readonly Task[],
  absences: readonly Absence[],
  today: ISODate,
  cal: WorkCalendar,
): LeaveDeadlineWarning[] {
  const horizon = cal.addWorkdays(today, 5)
  return absences
    .filter((a) => a.startDate > today && a.startDate <= horizon)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((absence) => ({
      absence,
      tasks: tasks
        .filter(
          (t) =>
            isActive(t) &&
            t.dueDate !== null &&
            t.dueDate >= absence.startDate &&
            t.dueDate <= absence.endDate,
        )
        .sort((a, b) => (a.dueDate as string).localeCompare(b.dueDate as string)),
    }))
    .filter((w) => w.tasks.length > 0)
}
