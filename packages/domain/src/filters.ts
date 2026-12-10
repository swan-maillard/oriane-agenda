import { dateOfInstant } from './dates'
import type { Category, ISODate, Priority, Task, TaskEvent, TaskStatus, Uuid } from './model'
import { isLate } from './task-state'

/** Marker for « Sans catégorie » in `categoryIds`. */
export const NO_CATEGORY = 'none'

export interface DateRange {
  from: ISODate | null
  to: ISODate | null
}

/** §7.11 combinable filters; an empty criterion does not filter. */
export interface TaskFilters {
  status: TaskStatus[]
  priority: Priority[]
  categoryIds: (Uuid | typeof NO_CATEGORY)[]
  planned: DateRange | null
  due: DateRange | null
  done: DateRange | null
  overdue: boolean
  undated: boolean
  text: string
}

export function emptyFilters(): TaskFilters {
  return {
    status: [],
    priority: [],
    categoryIds: [],
    planned: null,
    due: null,
    done: null,
    overdue: false,
    undated: false,
    text: '',
  }
}

export interface FilterContext {
  today: ISODate
  categories: readonly Category[]
  /** History of the tasks, for the text search over comments and events. */
  events?: readonly TaskEvent[]
}

const isSet = (r: DateRange | null): r is DateRange =>
  r !== null && (r.from !== null || r.to !== null)

function inRange(date: ISODate | null, r: DateRange): boolean {
  if (date === null) return false
  return (r.from === null || date >= r.from) && (r.to === null || date <= r.to)
}

/** Number of active criteria, for the discreet indicator (the search text is not a filter). */
export function activeFilterCount(f: TaskFilters): number {
  return [
    f.status.length > 0,
    f.priority.length > 0,
    f.categoryIds.length > 0,
    isSet(f.planned),
    isSet(f.due),
    isSet(f.done),
    f.overdue,
    f.undated,
  ].filter(Boolean).length
}

/** Lower case, accents removed, spaces collapsed. */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function eventText(e: TaskEvent): string {
  const values = Object.values(e.data).filter((v): v is string => typeof v === 'string')
  return [e.comment ?? '', ...values].join(' ')
}

/** §7.11 search: title, description, category, subtasks, comments, history; all words match. */
export function searchText(task: Task, query: string, ctx: FilterContext): boolean {
  const words = normalizeText(query).split(' ').filter(Boolean)
  if (words.length === 0) return true
  const category = ctx.categories.find((c) => c.id === task.categoryId)?.name ?? ''
  const history = (ctx.events ?? []).filter((e) => e.taskId === task.id).map(eventText)
  const haystack = normalizeText(
    [task.title, task.description, category, ...task.subtasks.map((s) => s.title), ...history].join(
      ' ',
    ),
  )
  return words.every((w) => haystack.includes(w))
}

export function matchesFilters(task: Task, f: TaskFilters, ctx: FilterContext): boolean {
  if (f.status.length > 0 && !f.status.includes(task.status)) return false
  if (f.priority.length > 0 && !f.priority.includes(task.priority)) return false
  if (f.categoryIds.length > 0 && !f.categoryIds.includes(task.categoryId ?? NO_CATEGORY))
    return false
  if (isSet(f.planned) && !inRange(task.plannedDate, f.planned)) return false
  if (isSet(f.due) && !inRange(task.dueDate, f.due)) return false
  if (isSet(f.done) && !inRange(task.completedAt ? dateOfInstant(task.completedAt) : null, f.done))
    return false
  if (f.overdue && !isLate(task, ctx.today)) return false
  if (f.undated && task.plannedDate !== null) return false
  return searchText(task, f.text, ctx)
}

/** Non-deleted tasks matching the filters. */
export function filterTasks(tasks: readonly Task[], f: TaskFilters, ctx: FilterContext): Task[] {
  return tasks.filter((t) => t.deletedAt === null && matchesFilters(t, f, ctx))
}
