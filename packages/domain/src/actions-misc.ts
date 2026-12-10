import { change, makeEvent } from './events'
import type { ActionContext, ActionResult, ISODate, Slot, Task, TaskEvent, Uuid } from './model'

const iso = (ctx: ActionContext): string => ctx.now.toISOString()

/**
 * §9.12 duplicate: title, description, category, priority and subtasks (unchecked) are copied;
 * status to do, new id, no due date, no history but `created` + `duplicated_from`.
 */
export function duplicateTask(
  source: Task,
  ctx: ActionContext,
  opts: { plannedDate?: ISODate | null; slot?: Slot } = {},
): ActionResult {
  const now = iso(ctx)
  const plannedDate = opts.plannedDate ?? null
  const task: Task = {
    id: ctx.newId(),
    title: source.title,
    status: 'todo',
    priority: source.priority,
    categoryId: source.categoryId,
    plannedDate,
    slot: plannedDate === null ? 'none' : (opts.slot ?? 'none'),
    dueDate: null,
    description: source.description,
    subtasks: source.subtasks.map((s) => ({ id: ctx.newId(), title: s.title, done: false })),
    recurrenceId: null,
    occurrenceDate: null,
    slotRank: ctx.now.getTime(),
    priorityRank: null,
    createdAt: now,
    completedAt: null,
    deletedAt: null,
    updatedAt: now,
  }
  return {
    task,
    events: [
      makeEvent(ctx, task, 'created', { to: { status: 'todo', plannedDate, slot: task.slot } }),
      makeEvent(ctx, task, 'duplicated_from', { sourceId: source.id }),
    ],
  }
}

/** §9.13 to the trash; history and fields are kept. */
export function deleteTask(task: Task, ctx: ActionContext): ActionResult {
  if (task.deletedAt !== null) return { error: 'already_deleted' }
  const next: Task = { ...task, deletedAt: iso(ctx), updatedAt: iso(ctx) }
  return {
    task: next,
    events: [
      makeEvent(ctx, next, 'deleted', change({ deletedAt: null }, { deletedAt: next.deletedAt })),
    ],
  }
}

/** §9.13 back from the trash; a past planned date makes it late again, nothing else changes. */
export function restoreTask(task: Task, ctx: ActionContext): ActionResult {
  if (task.deletedAt === null) return { error: 'not_deleted' }
  const next: Task = { ...task, deletedAt: null, updatedAt: iso(ctx) }
  return {
    task: next,
    events: [
      makeEvent(ctx, next, 'restored', change({ deletedAt: task.deletedAt }, { deletedAt: null })),
    ],
  }
}

/** A comment is a history event, not a field. */
export function addComment(task: Task, text: string, ctx: ActionContext): ActionResult {
  if (text.trim() === '') return { error: 'empty_comment' }
  return { task, events: [makeEvent(ctx, task, 'comment', {}, text)] }
}

export function addSubtask(task: Task, title: string, ctx: ActionContext): ActionResult {
  if (title.trim() === '') return { error: 'title_required' }
  const subtasks = [...task.subtasks, { id: ctx.newId(), title: title.trim(), done: false }]
  return { task: { ...task, subtasks, updatedAt: iso(ctx) }, events: [] }
}

export function toggleSubtask(task: Task, subtaskId: Uuid, ctx: ActionContext): ActionResult {
  if (!task.subtasks.some((s) => s.id === subtaskId)) return { error: 'subtask_not_found' }
  const subtasks = task.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s))
  return { task: { ...task, subtasks, updatedAt: iso(ctx) }, events: [] }
}

export function removeSubtask(task: Task, subtaskId: Uuid, ctx: ActionContext): ActionResult {
  if (!task.subtasks.some((s) => s.id === subtaskId)) return { error: 'subtask_not_found' }
  return {
    task: {
      ...task,
      subtasks: task.subtasks.filter((s) => s.id !== subtaskId),
      updatedAt: iso(ctx),
    },
    events: [],
  }
}

/**
 * §9.14 undo: the task goes back to its state before the action, and the action's events are to
 * be marked `undone` (command `event.undo`), so the review ignores them.
 */
export function undo(
  before: Task,
  events: readonly TaskEvent[],
): { task: Task; undoEventIds: Uuid[] } {
  return { task: before, undoEventIds: events.map((e) => e.id) }
}

/** Narrowing helper for action results. */
export function isError(result: ActionResult): result is { error: string } {
  return 'error' in result
}
