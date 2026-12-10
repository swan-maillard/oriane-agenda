import { updateTask } from './actions'
import { addDays } from './dates'
import type {
  ActionContext,
  ISODate,
  Recurrence,
  RecurrenceTemplate,
  Task,
  TaskEvent,
} from './model'

export type RuleChanges = Partial<
  Pick<Recurrence, 'frequency' | 'weekdays' | 'monthDay' | 'endDate' | 'nonWorkingRule'>
> & { template?: Partial<RecurrenceTemplate> }

/**
 * §6.7 « toutes les occurrences futures »: the rule closes the day before `fromDate`, a new rule
 * starts on it. Materialised occurrences from `fromDate` move to the new rule (same id and
 * occurrence date, so it does not create them again); those not done and not trashed also get
 * the new template fields. Past occurrences never change.
 */
export function editFutureOccurrences(
  rule: Recurrence,
  fromDate: ISODate,
  changes: RuleChanges,
  tasks: readonly Task[],
  ctx: ActionContext,
): {
  closedRule: Recurrence
  newRule: Recurrence
  updatedTasks: { task: Task; events: TaskEvent[] }[]
} {
  const now = ctx.now.toISOString()
  const closedRule: Recurrence = { ...rule, endDate: addDays(fromDate, -1), updatedAt: now }
  const template: RecurrenceTemplate = { ...rule.template, ...changes.template }
  const newRule: Recurrence = {
    ...rule,
    ...changes,
    template,
    id: ctx.newId(),
    startDate: fromDate,
    createdAt: now,
    updatedAt: now,
  }
  const updatedTasks = tasks
    .filter((t) => t.recurrenceId === rule.id && (t.occurrenceDate ?? '') >= fromDate)
    .map((t) => {
      // Done or trashed ones only change rule, so the new rule does not create them again.
      if (t.status === 'done' || t.deletedAt !== null) {
        return { task: { ...t, recurrenceId: newRule.id, updatedAt: now }, events: [] }
      }
      // Only the changed template fields, so a one-off edit of another field survives.
      const result = updateTask(t, changes.template ?? {}, ctx)
      const r = 'error' in result ? { task: t, events: [] } : result
      return { task: { ...r.task, recurrenceId: newRule.id, updatedAt: now }, events: r.events }
    })
  return { closedRule, newRule, updatedTasks }
}

/** §6.7 suspend from `from` to `until` (inclusive), or until resumed when `until` is null. */
export function pauseRule(
  rule: Recurrence,
  from: ISODate,
  until: ISODate | null,
  now: Date,
): Recurrence {
  return { ...rule, pausedFrom: from, pausedUntil: until, updatedAt: now.toISOString() }
}

/**
 * Resume from today: the paused span stays closed up to yesterday, so the days it covered are
 * not filled in afterwards. A pause that has not started yet is simply removed.
 */
export function resumeRule(rule: Recurrence, today: ISODate, now: Date): Recurrence {
  const yesterday = addDays(today, -1)
  const updatedAt = now.toISOString()
  if (rule.pausedFrom === null) return rule
  if (rule.pausedFrom > yesterday)
    return { ...rule, pausedFrom: null, pausedUntil: null, updatedAt }
  if (rule.pausedUntil !== null && rule.pausedUntil <= yesterday) return rule
  return { ...rule, pausedUntil: yesterday, updatedAt }
}
