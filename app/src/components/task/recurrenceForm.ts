import {
  addDays,
  isoWeekday,
  occurrencesBetween,
  type ActionContext,
  type Frequency,
  type ISODate,
  type Occurrence,
  type Recurrence,
  type RuleChanges,
  type Task,
  type WorkCalendar,
} from '@oriane/domain'

/** The recurrence editor's fields (specs §6.7); `none` = the task does not repeat. */
export interface RecurrenceForm {
  frequency: Frequency | 'none'
  weekdays: number[]
  monthDay: number | null
  startDate: ISODate
  endDate: ISODate | null
  nonWorkingRule: 'postpone' | 'skip'
}

export const FREQUENCY_OPTIONS: { value: RecurrenceForm['frequency']; label: string }[] = [
  { value: 'none', label: 'Ne se répète pas' },
  { value: 'workdays', label: 'Tous les jours travaillés' },
  { value: 'weekly', label: 'Toutes les semaines' },
  { value: 'biweekly', label: 'Toutes les deux semaines' },
  { value: 'monthly', label: 'Tous les mois' },
  { value: 'weekdays', label: 'Certains jours de la semaine' },
]

export const WEEKDAYS = [
  { value: 1, label: 'Lundi' },
  { value: 2, label: 'Mardi' },
  { value: 3, label: 'Mercredi' },
  { value: 4, label: 'Jeudi' },
  { value: 5, label: 'Vendredi' },
  { value: 6, label: 'Samedi' },
  { value: 7, label: 'Dimanche' },
]

export const usesWeekdays = (f: RecurrenceForm['frequency']): boolean =>
  f === 'weekly' || f === 'biweekly' || f === 'weekdays'

export function formFromRule(
  rule: Recurrence | undefined,
  task: Pick<Task, 'plannedDate'>,
  today: ISODate,
): RecurrenceForm {
  if (rule) {
    return {
      frequency: rule.frequency,
      weekdays: [...rule.weekdays],
      monthDay: rule.monthDay,
      startDate: rule.startDate,
      endDate: rule.endDate,
      nonWorkingRule: rule.nonWorkingRule,
    }
  }
  const start = task.plannedDate ?? today
  return {
    frequency: 'none',
    weekdays: [isoWeekday(start)],
    monthDay: Number(start.slice(8, 10)),
    startDate: start,
    endDate: null,
    nonWorkingRule: 'postpone',
  }
}

/** Moves the defaults taken from a day (weekday, day of the month) when the task's date changes. */
export function retargetForm(form: RecurrenceForm, from: ISODate, to: ISODate): RecurrenceForm {
  const sameWeekday = form.weekdays.length === 1 && form.weekdays[0] === isoWeekday(from)
  return {
    ...form,
    startDate: to,
    weekdays: sameWeekday ? [isoWeekday(to)] : form.weekdays,
    monthDay: form.monthDay === Number(from.slice(8, 10)) ? Number(to.slice(8, 10)) : form.monthDay,
  }
}

/** A field the form must fix before saving, or null. */
export function formError(form: RecurrenceForm): string | null {
  if (form.frequency === 'weekdays' && form.weekdays.length === 0)
    return 'Choisissez au moins un jour.'
  if (form.endDate !== null && form.endDate < form.startDate)
    return 'La date de fin doit suivre la date de début.'
  return null
}

function ruleFields(form: RecurrenceForm): Pick<Recurrence, 'weekdays' | 'monthDay'> {
  return {
    weekdays: usesWeekdays(form.frequency) ? [...form.weekdays].sort((a, b) => a - b) : [],
    monthDay: form.frequency === 'monthly' ? form.monthDay : null,
  }
}

/** A new rule whose template is the task as it is now. */
export function ruleFromForm(form: RecurrenceForm, task: Task, ctx: ActionContext): Recurrence {
  const now = ctx.now.toISOString()
  return {
    id: ctx.newId(),
    template: {
      title: task.title,
      description: task.description,
      priority: task.priority,
      categoryId: task.categoryId,
      slot: task.slot,
      subtasks: task.subtasks.map((s) => ({ ...s, done: false })),
    },
    frequency: form.frequency === 'none' ? 'weekly' : form.frequency,
    ...ruleFields(form),
    startDate: form.startDate,
    endDate: form.endDate,
    nonWorkingRule: form.nonWorkingRule,
    pausedFrom: null,
    pausedUntil: null,
    createdAt: now,
    updatedAt: now,
  }
}

/** What changed between the rule and the form, for « toutes les occurrences futures ». */
export function ruleChanges(rule: Recurrence, form: RecurrenceForm): RuleChanges {
  const out: RuleChanges = {}
  const fields = ruleFields(form)
  if (form.frequency !== 'none' && form.frequency !== rule.frequency) out.frequency = form.frequency
  if (fields.weekdays.join() !== rule.weekdays.join()) out.weekdays = fields.weekdays
  if (fields.monthDay !== rule.monthDay) out.monthDay = fields.monthDay
  if (form.endDate !== rule.endDate) out.endDate = form.endDate
  if (form.nonWorkingRule !== rule.nonWorkingRule) out.nonWorkingRule = form.nonWorkingRule
  return out
}

/** The first occurrence of a new rule: the task becomes it, so no duplicate is created. */
export function firstOccurrence(rule: Recurrence, cal: WorkCalendar): Occurrence | undefined {
  return occurrencesBetween(rule, rule.startDate, addDays(rule.startDate, 400), cal)[0]
}

/** The task linked to the rule's first occurrence (same date as that occurrence). */
export function attachToRule(task: Task, rule: Recurrence, occ: Occurrence, now: Date): Task {
  return {
    ...task,
    recurrenceId: rule.id,
    occurrenceDate: occ.occurrenceDate,
    plannedDate: occ.plannedDate,
    updatedAt: now.toISOString(),
  }
}
