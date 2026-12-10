import type { WorkCalendar } from './calendar'
import { addDays, startOfWeek } from './dates'
import { change, makeEvent, type TrackedFields } from './events'
import type {
  ActionContext,
  ActionResult,
  ISODate,
  Priority,
  Slot,
  Subtask,
  Task,
  TaskEvent,
  TaskStatus,
  Uuid,
} from './model'

/** Error codes returned instead of a task when a rule is broken. */
export type ActionError =
  | 'title_required'
  | 'title_too_long'
  | 'follow_requires_date'
  | 'invalid_status'
  | 'already_done'
  | 'not_done'
  | 'not_follow'
  | 'task_done'
  | 'already_deleted'
  | 'not_deleted'
  | 'empty_comment'
  | 'subtask_not_found'

const fail = (error: ActionError): { error: ActionError } => ({ error })
const iso = (ctx: ActionContext): string => ctx.now.toISOString()

function checkTitle(title: string): ActionError | null {
  const t = title.trim()
  if (t === '') return 'title_required'
  if (t.length > 200) return 'title_too_long'
  return null
}

export interface NewTaskInput {
  title: string
  status?: TaskStatus
  priority?: Priority
  categoryId?: Uuid | null
  plannedDate?: ISODate | null
  slot?: Slot
  dueDate?: ISODate | null
  description?: string
  subtasks?: Subtask[]
  comment?: string | null
}

/**
 * §3.3 defaults: to do, moderate, no slot, no category, no date. `slotRank` starts at the creation
 * time in ms, so a new task lands under the ones already ordered by hand (ranks 0…n).
 */
export function createTask(input: NewTaskInput, ctx: ActionContext): ActionResult {
  const titleError = checkTitle(input.title)
  if (titleError) return fail(titleError)
  const status = input.status ?? 'todo'
  if (status === 'done') return fail('invalid_status')
  const plannedDate = input.plannedDate ?? null
  if (status === 'follow' && plannedDate === null) return fail('follow_requires_date')
  const now = iso(ctx)
  const task: Task = {
    id: ctx.newId(),
    title: input.title.trim(),
    status,
    priority: input.priority ?? 'moderate',
    categoryId: input.categoryId ?? null,
    plannedDate,
    slot: input.slot ?? 'none',
    dueDate: input.dueDate ?? null,
    description: input.description ?? '',
    subtasks: input.subtasks ?? [],
    recurrenceId: null,
    occurrenceDate: null,
    slotRank: ctx.now.getTime(),
    priorityRank: null,
    createdAt: now,
    completedAt: null,
    deletedAt: null,
    updatedAt: now,
  }
  const events = [
    makeEvent(
      ctx,
      task,
      'created',
      { to: { status, plannedDate, slot: task.slot } },
      input.comment,
    ),
  ]
  if (status === 'follow') {
    events.push(
      makeEvent(
        ctx,
        task,
        'follow_started',
        change({ status: 'todo' }, { status: 'follow', plannedDate, slot: task.slot }),
      ),
    )
  }
  return { task, events }
}

export type TaskPatch = Partial<
  Pick<
    Task,
    | 'title'
    | 'description'
    | 'priority'
    | 'categoryId'
    | 'plannedDate'
    | 'slot'
    | 'dueDate'
    | 'status'
    | 'subtasks'
  >
>

/** Detail-sheet edit: one history event per tracked change (§4.7). */
export function updateTask(task: Task, patch: TaskPatch, ctx: ActionContext): ActionResult {
  const next: Task = { ...task, ...patch }
  if (patch.title !== undefined) {
    const titleError = checkTitle(patch.title)
    if (titleError) return fail(titleError)
    next.title = patch.title.trim()
  }
  if (next.status === 'follow' && next.plannedDate === null) return fail('follow_requires_date')
  const events: TaskEvent[] = []
  const add = (type: TaskEvent['type'], from: TrackedFields, to: TrackedFields) =>
    events.push(makeEvent(ctx, next, type, change(from, to)))
  if (next.title !== task.title) add('title_changed', { title: task.title }, { title: next.title })
  if (next.priority !== task.priority)
    add('priority_changed', { priority: task.priority }, { priority: next.priority })
  if (next.categoryId !== task.categoryId)
    add('category_changed', { categoryId: task.categoryId }, { categoryId: next.categoryId })
  if (next.dueDate !== task.dueDate)
    add('due_changed', { dueDate: task.dueDate }, { dueDate: next.dueDate })
  if (next.plannedDate !== task.plannedDate || next.slot !== task.slot) {
    add(
      'planned_changed',
      { plannedDate: task.plannedDate, slot: task.slot },
      { plannedDate: next.plannedDate, slot: next.slot },
    )
  }
  if (next.status !== task.status) {
    const type =
      next.status === 'done' ? 'completed' : task.status === 'done' ? 'reopened' : 'status_changed'
    add(type, { status: task.status }, { status: next.status })
    next.completedAt = next.status === 'done' ? iso(ctx) : null
  }
  const changed =
    events.length > 0 || patch.description !== undefined || patch.subtasks !== undefined
  return { task: changed ? { ...next, updatedAt: iso(ctx) } : task, events }
}

/** §4.6 the check box: done now, completion time recorded. */
export function completeTask(
  task: Task,
  ctx: ActionContext,
  comment: string | null = null,
): ActionResult {
  if (task.status === 'done') return fail('already_done')
  const next: Task = { ...task, status: 'done', completedAt: iso(ctx), updatedAt: iso(ctx) }
  return {
    task: next,
    events: [
      makeEvent(
        ctx,
        next,
        'completed',
        change({ status: task.status }, { status: 'done' }),
        comment,
      ),
    ],
  }
}

/** §9.11 reopen: chosen status, optional new date (required to follow); `completed` stays. */
export function reopenTask(
  task: Task,
  opts: {
    status: 'todo' | 'follow'
    plannedDate?: ISODate | null
    slot?: Slot
    comment?: string | null
  },
  ctx: ActionContext,
): ActionResult {
  if (task.status !== 'done') return fail('not_done')
  const plannedDate = opts.plannedDate === undefined ? task.plannedDate : opts.plannedDate
  if (opts.status === 'follow' && plannedDate === null) return fail('follow_requires_date')
  const slot = opts.slot ?? task.slot
  const next: Task = {
    ...task,
    status: opts.status,
    plannedDate,
    slot,
    completedAt: null,
    updatedAt: iso(ctx),
  }
  const data = change(
    { status: 'done', plannedDate: task.plannedDate, slot: task.slot },
    { status: opts.status, plannedDate, slot },
  )
  return { task: next, events: [makeEvent(ctx, next, 'reopened', data, opts.comment)] }
}

/** §4.4 « Suivre »: becomes a follow-up on the chosen date; everything else is kept. */
export function followTask(
  task: Task,
  opts: { date: ISODate | null; slot?: Slot; comment?: string | null },
  ctx: ActionContext,
): ActionResult {
  if (task.status === 'done') return fail('task_done')
  if (!opts.date) return fail('follow_requires_date')
  const slot = opts.slot ?? task.slot
  const next: Task = {
    ...task,
    status: 'follow',
    plannedDate: opts.date,
    slot,
    updatedAt: iso(ctx),
  }
  const data = change(
    { status: task.status, plannedDate: task.plannedDate, slot: task.slot },
    { status: 'follow', plannedDate: opts.date, slot },
  )
  return { task: next, events: [makeEvent(ctx, next, 'follow_started', data, opts.comment)] }
}

/** §4.5 « Relance effectuée » / « Vérification effectuée »: stays followed, moves to the date. */
export function logFollowUp(
  task: Task,
  opts: { kind: 'reminder' | 'check'; date: ISODate | null; slot?: Slot; comment?: string | null },
  ctx: ActionContext,
): ActionResult {
  if (task.status !== 'follow') return fail('not_follow')
  if (!opts.date) return fail('follow_requires_date')
  const slot = opts.slot ?? task.slot
  const next: Task = { ...task, plannedDate: opts.date, slot, updatedAt: iso(ctx) }
  const type = opts.kind === 'reminder' ? 'reminder_done' : 'check_done'
  const data = change(
    { plannedDate: task.plannedDate, slot: task.slot },
    { plannedDate: opts.date, slot },
  )
  return { task: next, events: [makeEvent(ctx, next, type, data, opts.comment)] }
}

/**
 * §6.5 manual move (drag or report menu). Never touches the due date. Same day and slot is only a
 * reorder: no event. Placing an undated task is a first planning (`planned_changed`), not a report.
 */
export function postponeTask(
  task: Task,
  target: { date: ISODate | null; slot: Slot },
  via: 'drag' | 'menu',
  ctx: ActionContext,
  comment: string | null = null,
): ActionResult {
  if (task.status === 'done') return fail('task_done')
  if (task.status === 'follow' && target.date === null) return fail('follow_requires_date')
  if (target.date === task.plannedDate && target.slot === task.slot) return { task, events: [] }
  const next: Task = {
    ...task,
    plannedDate: target.date,
    slot: target.slot,
    slotRank: ctx.now.getTime(),
    updatedAt: iso(ctx),
  }
  const type = task.plannedDate === null ? 'planned_changed' : 'postponed'
  const data = {
    ...change(
      { plannedDate: task.plannedDate, slot: task.slot },
      { plannedDate: target.date, slot: target.slot },
    ),
    via,
  }
  return { task: next, events: [makeEvent(ctx, next, type, data, comment)] }
}

export interface QuickPostponeOption {
  key: 'this-afternoon' | 'next-workday' | 'next-week' | 'pick'
  label: string
  /** null for « Choisir une date ». */
  date: ISODate | null
  /** null = keep the task's slot. */
  slot: Slot | null
}

/** §6.5 report menu options; « Cet après-midi » only when today is worked. */
export function quickPostponeOptions(today: ISODate, cal: WorkCalendar): QuickPostponeOption[] {
  const out: QuickPostponeOption[] = []
  if (cal.isWorkday(today))
    out.push({ key: 'this-afternoon', label: 'Cet après-midi', date: today, slot: 'afternoon' })
  const next = cal.nextWorkday(today)
  out.push({
    key: 'next-workday',
    label: next === addDays(today, 1) ? 'Demain' : 'Prochain jour travaillé',
    date: next,
    slot: null,
  })
  out.push({
    key: 'next-week',
    label: 'La semaine prochaine',
    date: cal.workdayOnOrAfter(addDays(startOfWeek(today), 7)),
    slot: null,
  })
  out.push({ key: 'pick', label: 'Choisir une date', date: null, slot: null })
  return out
}
