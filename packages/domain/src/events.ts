import type { ActionContext, Task, TaskEvent, TaskEventType, Uuid } from './model'

/** The task fields an event may record in `data.from` / `data.to`. */
export type TrackedFields = Partial<
  Pick<
    Task,
    | 'title'
    | 'status'
    | 'priority'
    | 'categoryId'
    | 'plannedDate'
    | 'slot'
    | 'dueDate'
    | 'deletedAt'
  >
>

export function categoryName(ctx: ActionContext, id: Uuid | null): string | null {
  if (id === null) return null
  return ctx.categories?.find((c) => c.id === id)?.name ?? null
}

/**
 * Builds a history event. A change carries `data.from` / `data.to` as partial task fields, so the
 * review can replay history backwards; every event keeps the title and category name of the moment.
 */
export function makeEvent(
  ctx: ActionContext,
  task: Task,
  type: TaskEventType,
  data: Record<string, unknown> = {},
  comment: string | null = null,
): TaskEvent {
  const text = comment?.trim() ?? ''
  return {
    id: ctx.newId(),
    taskId: task.id,
    type,
    at: ctx.now.toISOString(),
    data: {
      ...data,
      titleAtEvent: task.title,
      categoryNameAtEvent: categoryName(ctx, task.categoryId),
    },
    comment: text === '' ? null : text,
    undone: false,
  }
}

export function change(
  from: TrackedFields,
  to: TrackedFields,
): { from: TrackedFields; to: TrackedFields } {
  return { from, to }
}

/** Marks events as undone (§9.14): they stay in history, struck through, ignored by the review. */
export function markUndone(events: readonly TaskEvent[], ids: readonly Uuid[]): TaskEvent[] {
  const set = new Set(ids)
  return events.map((e) => (set.has(e.id) ? { ...e, undone: true } : e))
}
