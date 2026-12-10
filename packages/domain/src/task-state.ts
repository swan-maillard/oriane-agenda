import type { WorkCalendar } from './calendar'
import type { ISODate, Slot, Task } from './model'

/** Not done and not in the trash. */
export function isActive(task: Task): boolean {
  return task.status !== 'done' && task.deletedAt === null
}

/** §9.4: active and planned before today. An undated task is never late by planning (§9.1). */
export function isPlanningOverdue(task: Task, today: ISODate): boolean {
  return isActive(task) && task.plannedDate !== null && task.plannedDate < today
}

/** §9.5: active and due before today. */
export function isDueOverdue(task: Task, today: ISODate): boolean {
  return isActive(task) && task.dueDate !== null && task.dueDate < today
}

/** Late in either sense (planning or deadline). */
export function isLate(task: Task, today: ISODate): boolean {
  return isPlanningOverdue(task, today) || isDueOverdue(task, today)
}

export type DueState = 'overdue' | 'today' | 'soon' | null

/** §5.2: deadline signal; "soon" = within the next 2 workdays. Never changes the priority. */
export function dueState(task: Task, today: ISODate, cal: WorkCalendar): DueState {
  if (!isActive(task) || task.dueDate === null) return null
  if (task.dueDate < today) return 'overdue'
  if (task.dueDate === today) return 'today'
  if (task.dueDate <= cal.addWorkdays(today, 2)) return 'soon'
  return null
}

export interface Placement {
  /** The day the task is shown on. */
  date: ISODate
  slot: Slot
  /** §6.4: shown after its planned day because it was not done. */
  carried: boolean
  /** The planned date kept on the task, shown as « prévue le … » when carried. */
  originDate: ISODate | null
}

/**
 * §6.4 / §9.4: where an active dated task is shown. A past planned date shows on the first
 * workday from today, in the same slot, without changing the task; one placement per task, so
 * no duplicate. Done, trashed and undated tasks have no placement.
 */
export function displayDate(task: Task, today: ISODate, cal: WorkCalendar): Placement | null {
  if (!isActive(task) || task.plannedDate === null) return null
  if (task.plannedDate < today) {
    return {
      date: cal.workdayOnOrAfter(today),
      slot: task.slot,
      carried: true,
      originDate: task.plannedDate,
    }
  }
  return { date: task.plannedDate, slot: task.slot, carried: false, originDate: null }
}

/** Days a task stays in the trash before it is removed for good. */
export const TRASH_DAYS = 30

/** Ids of the trashed tasks older than `TRASH_DAYS`: removed when the app opens. */
export function expiredTrash(tasks: readonly Task[], now: Date): Task['id'][] {
  const limit = now.getTime() - TRASH_DAYS * 86_400_000
  return tasks
    .filter((t) => t.deletedAt !== null && Date.parse(t.deletedAt) < limit)
    .map((t) => t.id)
}
