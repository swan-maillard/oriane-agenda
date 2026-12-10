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

// Caches by identity: tasks, events and their lists are replaced on change, never mutated.
const ownText = new WeakMap<Task, string>()
const historyText = new WeakMap<readonly TaskEvent[], Map<Uuid, string>>()

function taskText(task: Task): string {
  let text = ownText.get(task)
  if (text === undefined) {
    text = normalizeText(
      [task.title, task.description, ...task.subtasks.map((s) => s.title)].join(' '),
    )
    ownText.set(task, text)
  }
  return text
}

const oneEventText = new WeakMap<TaskEvent, string>()

/** Normalised history text of every task, built once per list from each event's cached text. */
function historyOf(events: readonly TaskEvent[]): Map<Uuid, string> {
  let byTask = historyText.get(events)
  if (byTask === undefined) {
    byTask = new Map<Uuid, string>()
    for (const e of events) {
      let text = oneEventText.get(e)
      if (text === undefined) {
        text = normalizeText(eventText(e))
        oneEventText.set(e, text)
      }
      if (!text) continue
      const before = byTask.get(e.taskId)
      byTask.set(e.taskId, before ? `${before} ${text}` : text)
    }
    historyText.set(events, byTask)
  }
  return byTask
}

/** Fills the search caches ahead of the first search (idle time after loading). */
export function prepareSearch(tasks: readonly Task[], events: readonly TaskEvent[]): void {
  historyOf(events)
  for (const task of tasks) taskText(task)
}

const normalized = new Map<string, string>()

/** `normalizeText`, remembered for the few strings asked again for each task (query, category). */
function normalizedOnce(s: string): string {
  let out = normalized.get(s)
  if (out === undefined) {
    if (normalized.size > 1000) normalized.clear()
    out = normalizeText(s)
    normalized.set(s, out)
  }
  return out
}

/** §7.11 search: title, description, category, subtasks, comments, history; all words match. */
export function searchText(task: Task, query: string, ctx: FilterContext): boolean {
  const words = normalizedOnce(query).split(' ').filter(Boolean)
  if (words.length === 0) return true
  const category = normalizedOnce(ctx.categories.find((c) => c.id === task.categoryId)?.name ?? '')
  const history = ctx.events?.length ? (historyOf(ctx.events).get(task.id) ?? '') : ''
  const own = taskText(task)
  // Words hold no space, so matching each part is the same as matching the parts joined.
  return words.every((w) => own.includes(w) || category.includes(w) || history.includes(w))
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
