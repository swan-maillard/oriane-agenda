import { v5 as uuidv5 } from 'uuid'
import type { WorkCalendar } from './calendar'
import {
  addDays,
  addMonths,
  diffDays,
  isoWeekday,
  lastDayOfMonth,
  makeDate,
  startOfWeek,
} from './dates'
import { makeEvent } from './events'
import type { ActionContext, ISODate, Recurrence, Task, TaskEvent } from './model'

/**
 * Deterministic occurrence id (data-model): UUID v5, namespace = the rule's id, name = the
 * occurrence date. Creating the same occurrence twice gives the same id, so never a duplicate.
 */
export function occurrenceId(ruleId: string, occurrenceDate: ISODate): string {
  return uuidv5(occurrenceDate, ruleId)
}

export interface Occurrence {
  /** Theoretical date, before the non-working-day rule. */
  occurrenceDate: ISODate
  /** Where it is planned once the rule is applied. */
  plannedDate: ISODate
}

/** How far back a postponed occurrence may come from (a long leave). */
const POSTPONE_LOOKBACK = 62
/** Materialisation window: shorter than the 30-day trash purge, so a purged one never returns. */
export const MATERIALIZE_LOOKBACK_DAYS = 28

function weekdaysOf(rule: Recurrence): number[] {
  return rule.weekdays.length > 0 ? rule.weekdays : [isoWeekday(rule.startDate)]
}

function isPaused(rule: Recurrence, date: ISODate): boolean {
  if (rule.pausedFrom === null || date < rule.pausedFrom) return false
  return rule.pausedUntil === null || date <= rule.pausedUntil
}

function theoreticalDates(
  rule: Recurrence,
  from: ISODate,
  to: ISODate,
  cal: WorkCalendar,
): ISODate[] {
  const start = from > rule.startDate ? from : rule.startDate
  const end = rule.endDate !== null && rule.endDate < to ? rule.endDate : to
  const out: ISODate[] = []
  if (start > end) return out
  if (rule.frequency === 'monthly') {
    const day = rule.monthDay ?? Number(rule.startDate.slice(8, 10))
    for (let m = `${start.slice(0, 7)}-01`; m <= end; m = addMonths(m, 1)) {
      const y = Number(m.slice(0, 4))
      const mo = Number(m.slice(5, 7))
      const d = makeDate(y, mo, Math.min(day, lastDayOfMonth(y, mo)))
      if (d >= start && d <= end) out.push(d)
    }
    return out
  }
  const days = new Set(weekdaysOf(rule))
  const anchor = startOfWeek(rule.startDate)
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (rule.frequency === 'workdays') {
      if (cal.isWorkday(d)) out.push(d)
    } else if (days.has(isoWeekday(d))) {
      const weeks = diffDays(anchor, startOfWeek(d)) / 7
      if (rule.frequency !== 'biweekly' || weeks % 2 === 0) out.push(d)
    }
  }
  return out
}

/**
 * §6.7, §9.10, §12.8, §12.9: occurrences whose planned date falls in [from, to]. Paused dates
 * give nothing; a non-working day is postponed to the next workday or skipped, per the rule;
 * two occurrences landing on one day are both kept.
 */
export function occurrencesBetween(
  rule: Recurrence,
  from: ISODate,
  to: ISODate,
  cal: WorkCalendar,
): Occurrence[] {
  const out: Occurrence[] = []
  for (const occurrenceDate of theoreticalDates(rule, addDays(from, -POSTPONE_LOOKBACK), to, cal)) {
    if (isPaused(rule, occurrenceDate)) continue
    let plannedDate = occurrenceDate
    if (!cal.isWorkday(occurrenceDate)) {
      if (rule.nonWorkingRule === 'skip') continue
      plannedDate = cal.workdayOnOrAfter(occurrenceDate)
    }
    if (plannedDate >= from && plannedDate <= to) out.push({ occurrenceDate, plannedDate })
  }
  return out
}

function occurrenceTask(
  rule: Recurrence,
  occ: Occurrence,
  createdAt: string,
  slotRank: number,
): Task {
  const id = occurrenceId(rule.id, occ.occurrenceDate)
  const t = rule.template
  return {
    id,
    title: t.title,
    status: 'todo',
    priority: t.priority,
    categoryId: t.categoryId,
    plannedDate: occ.plannedDate,
    slot: t.slot,
    dueDate: null,
    description: t.description,
    subtasks: t.subtasks.map((s, i) => ({
      id: uuidv5(String(i), id),
      title: s.title,
      done: false,
    })),
    recurrenceId: rule.id,
    occurrenceDate: occ.occurrenceDate,
    slotRank,
    priorityRank: null,
    createdAt,
    completedAt: null,
    deletedAt: null,
    updatedAt: createdAt,
  }
}

function existingKeys(tasks: readonly Task[]): { ids: Set<string>; pairs: Set<string> } {
  return {
    ids: new Set(tasks.map((t) => t.id)),
    pairs: new Set(
      tasks.filter((t) => t.recurrenceId).map((t) => `${t.recurrenceId}|${t.occurrenceDate}`),
    ),
  }
}

function exists(keys: ReturnType<typeof existingKeys>, rule: Recurrence, occ: Occurrence): boolean {
  return (
    keys.ids.has(occurrenceId(rule.id, occ.occurrenceDate)) ||
    keys.pairs.has(`${rule.id}|${occ.occurrenceDate}`)
  )
}

/** Creates one occurrence (e.g. when the user edits a virtual one). */
export function materializeOne(
  rule: Recurrence,
  occ: Occurrence,
  ctx: ActionContext,
): { task: Task; events: TaskEvent[] } {
  const task = occurrenceTask(rule, occ, ctx.now.toISOString(), ctx.now.getTime())
  const data = {
    to: { status: 'todo', plannedDate: occ.plannedDate, slot: task.slot },
    recurrenceId: rule.id,
    occurrenceDate: occ.occurrenceDate,
  }
  return { task, events: [makeEvent(ctx, task, 'created', data)] }
}

/**
 * On opening: every occurrence planned up to today (within the look-back window) that does not
 * exist yet, trashed ones included in `tasks`. Idempotent thanks to the deterministic ids.
 */
export function materializeDue(
  rules: readonly Recurrence[],
  tasks: readonly Task[],
  today: ISODate,
  cal: WorkCalendar,
  ctx: ActionContext,
): { task: Task; events: TaskEvent[] }[] {
  const keys = existingKeys(tasks)
  const from = addDays(today, -MATERIALIZE_LOOKBACK_DAYS)
  return rules.flatMap((rule) =>
    occurrencesBetween(rule, from, today, cal)
      .filter((occ) => !exists(keys, rule, occ))
      .map((occ) => materializeOne(rule, occ, ctx)),
  )
}

export type VirtualTask = Task & { virtual: true }

/** §6.7 previews of future occurrences (after today) not materialised yet, for the views. */
export function virtualOccurrences(
  rules: readonly Recurrence[],
  tasks: readonly Task[],
  from: ISODate,
  to: ISODate,
  today: ISODate,
  cal: WorkCalendar,
): VirtualTask[] {
  const keys = existingKeys(tasks)
  const start = from > today ? from : addDays(today, 1)
  return rules.flatMap((rule) =>
    occurrencesBetween(rule, start, to, cal)
      .filter((occ) => !exists(keys, rule, occ))
      .map((occ) => ({ ...occurrenceTask(rule, occ, rule.createdAt, 0), virtual: true as const })),
  )
}
