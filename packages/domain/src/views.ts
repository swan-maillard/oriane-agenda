import type { DayInfo, WorkCalendar } from './calendar'
import { addDays, dateOfInstant, startOfWeek } from './dates'
import type { Category, ColorMode, ISODate, Slot, Task } from './model'
import { compareSlot } from './sorting'
import { displayDate, dueState, isActive, type DueState } from './task-state'
import { taskColorKey, type TaskColorKey } from './colors'

export const SLOTS: readonly Slot[] = ['morning', 'afternoon', 'none']

export interface PlacedTask {
  task: Task
  carried: boolean
  originDate: ISODate | null
  due: DueState
}

export interface DayColumn {
  date: ISODate
  info: DayInfo
  isToday: boolean
  slots: Record<Slot, PlacedTask[]>
  /** « En retard à reprendre »: tasks carried onto this day (today), oldest first, not in `slots`. */
  late: PlacedTask[]
  /** Tasks completed that day, for « Terminées aujourd'hui (n) », newest first. */
  doneOn: Task[]
  /** Active tasks shown that day. */
  count: number
}

const live = (t: Task): boolean => t.deletedAt === null

/** Paris calendar date of a task's completion. */
export function completedOn(task: Task): ISODate | null {
  return task.completedAt ? dateOfInstant(task.completedAt) : null
}

function placeAll(
  tasks: readonly Task[],
  today: ISODate,
  cal: WorkCalendar,
): Map<ISODate, PlacedTask[]> {
  const byDay = new Map<ISODate, PlacedTask[]>()
  for (const task of tasks) {
    const p = displayDate(task, today, cal)
    if (!p) continue
    const list = byDay.get(p.date) ?? []
    list.push({
      task,
      carried: p.carried,
      originDate: p.originDate,
      due: dueState(task, today, cal),
    })
    byDay.set(p.date, list)
  }
  return byDay
}

function doneByDay(tasks: readonly Task[]): Map<ISODate, Task[]> {
  const byDay = new Map<ISODate, Task[]>()
  for (const task of tasks) {
    const day = task.status === 'done' && live(task) ? completedOn(task) : null
    if (!day) continue
    byDay.set(day, [...(byDay.get(day) ?? []), task])
  }
  for (const list of byDay.values()) {
    list.sort((a, b) => ((a.completedAt as string) < (b.completedAt as string) ? 1 : -1))
  }
  return byDay
}

const bySlot = (a: PlacedTask, b: PlacedTask): number =>
  SLOTS.indexOf(a.task.slot) - SLOTS.indexOf(b.task.slot) || compareSlot(a.task, b.task)

function column(
  date: ISODate,
  placed: PlacedTask[],
  doneOn: Task[],
  today: ISODate,
  cal: WorkCalendar,
): DayColumn {
  const slots: Record<Slot, PlacedTask[]> = { morning: [], afternoon: [], none: [] }
  const late: PlacedTask[] = []
  for (const p of placed) (p.carried ? late : slots[p.task.slot]).push(p)
  for (const s of SLOTS) slots[s].sort((a, b) => compareSlot(a.task, b.task))
  late.sort(
    (a, b) => (a.originDate as string).localeCompare(b.originDate as string) || bySlot(a, b),
  )
  return {
    date,
    info: cal.dayInfo(date),
    isToday: date === today,
    slots,
    late,
    doneOn,
    count: placed.length,
  }
}

/** `nDays` days from `from`: workdays always, other days only when they hold tasks. */
function buildDays(
  tasks: readonly Task[],
  from: ISODate,
  nDays: number,
  today: ISODate,
  cal: WorkCalendar,
): DayColumn[] {
  const placed = placeAll(tasks, today, cal)
  const done = doneByDay(tasks)
  const out: DayColumn[] = []
  for (let i = 0; i < nDays; i++) {
    const d = addDays(from, i)
    const p = placed.get(d) ?? []
    const dn = done.get(d) ?? []
    if (cal.isWorkday(d) || p.length > 0 || dn.length > 0) out.push(column(d, p, dn, today, cal))
  }
  return out
}

/** §7.2 the week grid. */
export function buildWeek(
  tasks: readonly Task[],
  weekStart: ISODate,
  today: ISODate,
  cal: WorkCalendar,
): DayColumn[] {
  return buildDays(tasks, startOfWeek(weekStart), 7, today, cal)
}

/** §7.4 days one under the other, from `from`. */
export function buildVertical(
  tasks: readonly Task[],
  from: ISODate,
  nDays: number,
  today: ISODate,
  cal: WorkCalendar,
): DayColumn[] {
  return buildDays(tasks, from, nDays, today, cal)
}

export interface DayView extends DayColumn {
  /** « Suivis prévus ce jour »: follow-ups planned this day (not in `slots`). */
  followUps: PlacedTask[]
}

/** §7.3 one day; each task appears once: slots hold the to-do tasks planned that day. */
export function buildDay(
  tasks: readonly Task[],
  date: ISODate,
  today: ISODate,
  cal: WorkCalendar,
): DayView {
  const placed = placeAll(tasks, today, cal).get(date) ?? []
  const isFollowUp = (p: PlacedTask) => !p.carried && p.task.status === 'follow'
  return {
    ...column(
      date,
      placed.filter((p) => !isFollowUp(p)),
      doneByDay(tasks).get(date) ?? [],
      today,
      cal,
    ),
    count: placed.length,
    followUps: placed.filter(isFollowUp).sort(bySlot),
  }
}

/** §7.5 « À planifier »: active to-do tasks without a date, oldest first. */
export function unplanned(tasks: readonly Task[]): Task[] {
  return tasks
    .filter((t) => isActive(t) && t.status === 'todo' && t.plannedDate === null)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export interface FollowUpGroups {
  late: Task[]
  thisWeek: Task[]
  upcoming: Task[]
}

function compareChrono(a: Task, b: Task): number {
  return (
    (a.plannedDate as string).localeCompare(b.plannedDate as string) ||
    SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) ||
    compareSlot(a, b)
  )
}

/** §7.7 every follow-up: late (planned before today), this week (to Sunday), upcoming. */
export function followUps(tasks: readonly Task[], today: ISODate): FollowUpGroups {
  const weekEnd = addDays(startOfWeek(today), 6)
  const list = tasks
    .filter((t) => isActive(t) && t.status === 'follow' && t.plannedDate !== null)
    .sort(compareChrono)
  return {
    late: list.filter((t) => (t.plannedDate as string) < today),
    thisWeek: list.filter(
      (t) => (t.plannedDate as string) >= today && (t.plannedDate as string) <= weekEnd,
    ),
    upcoming: list.filter((t) => (t.plannedDate as string) > weekEnd),
  }
}

export interface CategoryGroup {
  category: Category | null
  tasks: Task[]
  count: number
}

/** §7.8 active tasks per category in the user's order, then « Sans catégorie ». */
export function byCategory(
  tasks: readonly Task[],
  categories: readonly Category[],
): CategoryGroup[] {
  const active = tasks.filter(isActive)
  const known = new Set(categories.map((c) => c.id))
  const groups: CategoryGroup[] = [...categories]
    .sort((a, b) => a.position - b.position)
    .map((category) => {
      const list = active.filter((t) => t.categoryId === category.id)
      return { category, tasks: list, count: list.length }
    })
  const none = active.filter((t) => t.categoryId === null || !known.has(t.categoryId))
  groups.push({ category: null, tasks: none, count: none.length })
  return groups
}

/** §7.10 done tasks completed in the inclusive range (Paris dates), newest first. */
export function doneList(
  tasks: readonly Task[],
  range: { from?: ISODate; to?: ISODate } = {},
): Task[] {
  return tasks
    .filter((t) => {
      const day = t.status === 'done' && live(t) ? completedOn(t) : null
      return day !== null && (!range.from || day >= range.from) && (!range.to || day <= range.to)
    })
    .sort((a, b) => (b.completedAt as string).localeCompare(a.completedAt as string))
}

export interface MonthCell {
  date: ISODate
  inMonth: boolean
  isToday: boolean
  info: DayInfo
  counts: {
    total: number
    todo: number
    follow: number
    done: number
    urgent: number
    moderate: number
    low: number
  }
  /** Up to 3 distinct colours of the day's active tasks. */
  dots: TaskColorKey[]
}

/** §7.9 a 6×7 grid starting on the Monday on or before the 1st of `month` (any date of it). */
export function monthGrid(
  month: ISODate,
  tasks: readonly Task[],
  today: ISODate,
  cal: WorkCalendar,
  colors: { mode: ColorMode; categories: readonly Category[] } = {
    mode: 'category',
    categories: [],
  },
): MonthCell[][] {
  const first = `${month.slice(0, 7)}-01`
  const start = startOfWeek(first)
  const placed = placeAll(tasks, today, cal)
  const done = doneByDay(tasks)
  const rows: MonthCell[][] = []
  for (let r = 0; r < 6; r++) {
    const row: MonthCell[] = []
    for (let c = 0; c < 7; c++) {
      const date = addDays(start, r * 7 + c)
      const active = (placed.get(date) ?? []).map((p) => p.task)
      const doneTasks = done.get(date) ?? []
      const all = [...active, ...doneTasks]
      const count = (f: (t: Task) => boolean) => all.filter(f).length
      const dots = [...new Set(active.map((t) => taskColorKey(t, colors.mode, colors.categories)))]
      row.push({
        date,
        inMonth: date.slice(0, 7) === month.slice(0, 7),
        isToday: date === today,
        info: cal.dayInfo(date),
        counts: {
          total: all.length,
          todo: count((t) => t.status === 'todo'),
          follow: count((t) => t.status === 'follow'),
          done: doneTasks.length,
          urgent: count((t) => t.priority === 'urgent'),
          moderate: count((t) => t.priority === 'moderate'),
          low: count((t) => t.priority === 'low'),
        },
        dots: dots.slice(0, 3),
      })
    }
    rows.push(row)
  }
  return rows
}
