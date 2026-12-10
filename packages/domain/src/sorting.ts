import type { WorkCalendar } from './calendar'
import type { ISODate, Priority, Task, Uuid } from './model'
import { dueState, isActive } from './task-state'

export const PRIORITY_ORDER: readonly Priority[] = ['urgent', 'moderate', 'low']

/**
 * §5.3 automatic bucket: 0 due date past, 1 planned date past, 2 nearest deadlines (due today or
 * within 2 workdays, §5.2), 3 other dated tasks, 4 undated.
 */
export function autoBucket(task: Task, today: ISODate, cal: WorkCalendar): number {
  if (task.dueDate !== null && task.dueDate < today) return 0
  if (task.plannedDate !== null && task.plannedDate < today) return 1
  const due = dueState(task, today, cal)
  if (due === 'today' || due === 'soon') return 2
  if (task.plannedDate !== null || task.dueDate !== null) return 3
  return 4
}

function bucketKey(task: Task, bucket: number): string {
  if (bucket === 0 || bucket === 2) return task.dueDate as string
  if (bucket === 1) return task.plannedDate as string
  if (bucket === 3) {
    const dates = [task.plannedDate, task.dueDate].filter((d): d is string => d !== null)
    return dates.sort()[0] as string
  }
  return ''
}

function tieBreak(a: Task, b: Task): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

/** §5.3 automatic order inside a priority group. */
export function compareAuto(a: Task, b: Task, today: ISODate, cal: WorkCalendar): number {
  const ba = autoBucket(a, today, cal)
  const bb = autoBucket(b, today, cal)
  if (ba !== bb) return ba - bb
  const ka = bucketKey(a, ba)
  const kb = bucketKey(b, bb)
  if (ka !== kb) return ka < kb ? -1 : 1
  return tieBreak(a, b)
}

/** Manual ranks first (by rank), then unranked tasks in automatic order. */
export function sortPriorityGroup(
  tasks: readonly Task[],
  today: ISODate,
  cal: WorkCalendar,
): Task[] {
  return [...tasks].sort((a, b) => {
    const ra = a.priorityRank
    const rb = b.priorityRank
    if (ra !== null && rb !== null) return ra - rb || tieBreak(a, b)
    if (ra !== null) return -1
    if (rb !== null) return 1
    return compareAuto(a, b, today, cal)
  })
}

export interface PriorityGroup {
  priority: Priority
  tasks: Task[]
  count: number
  /** True when the group holds a manual order (offer « Revenir au classement automatique »). */
  manual: boolean
}

/** §7.6: every active task (follow-ups and undated too), grouped urgent → moderate → low. */
export function priorityGroups(
  tasks: readonly Task[],
  today: ISODate,
  cal: WorkCalendar,
): PriorityGroup[] {
  const active = tasks.filter(isActive)
  return PRIORITY_ORDER.map((priority) => {
    const group = sortPriorityGroup(
      active.filter((t) => t.priority === priority),
      today,
      cal,
    )
    return {
      priority,
      tasks: group,
      count: group.length,
      manual: group.some((t) => t.priorityRank !== null),
    }
  })
}

/** Moves `movedId` to `toIndex` in an already ordered list; returns the new order. */
export function moveInList<T extends { id: Uuid }>(
  ordered: readonly T[],
  movedId: Uuid,
  toIndex: number,
): T[] {
  const from = ordered.findIndex((t) => t.id === movedId)
  if (from < 0) return [...ordered]
  const out = [...ordered]
  const [moved] = out.splice(from, 1) as [T]
  out.splice(Math.max(0, Math.min(toIndex, out.length)), 0, moved)
  return out
}

export interface RankPatch {
  id: Uuid
  priorityRank: number | null
}

/** §5.3 manual reorder: every task of the group gets its index as rank; only changes returned. */
export function reorderRanks(
  ordered: readonly Task[],
  movedId: Uuid,
  toIndex: number,
): RankPatch[] {
  return moveInList(ordered, movedId, toIndex)
    .map((t, i) => ({ task: t, rank: i }))
    .filter(({ task, rank }) => task.priorityRank !== rank)
    .map(({ task, rank }) => ({ id: task.id, priorityRank: rank }))
}

/** §5.3 « Revenir au classement automatique ». */
export function resetGroupOrder(group: readonly Task[]): RankPatch[] {
  return group.filter((t) => t.priorityRank !== null).map((t) => ({ id: t.id, priorityRank: null }))
}

/** Order inside a half-day: `slotRank`, then creation time. */
export function compareSlot(a: Task, b: Task): number {
  return a.slotRank - b.slotRank || tieBreak(a, b)
}

export interface SlotRankPatch {
  id: Uuid
  slotRank: number
}

/** §7.2 manual reorder inside one half-day; never changes date, slot or priority. */
export function reorderSlot(
  ordered: readonly Task[],
  movedId: Uuid,
  toIndex: number,
): SlotRankPatch[] {
  return moveInList(ordered, movedId, toIndex)
    .map((t, i) => ({ task: t, rank: i }))
    .filter(({ task, rank }) => task.slotRank !== rank)
    .map(({ task, rank }) => ({ id: task.id, slotRank: rank }))
}

/** Applies rank patches to a task list (convenience for stores and tests). */
export function applyPatches<P extends { id: Uuid }>(
  tasks: readonly Task[],
  patches: readonly P[],
): Task[] {
  const byId = new Map(patches.map((p) => [p.id, p]))
  return tasks.map((t) => {
    const p = byId.get(t.id)
    return p ? { ...t, ...p } : t
  })
}
