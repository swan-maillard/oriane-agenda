import {
  leaveDeadlineWarnings,
  planningWarnings,
  type ISODate,
  type Priority,
  type Slot,
  type Task,
  type TaskStatus,
} from '@oriane/domain'
import { computed, type Ref } from 'vue'
import type { DayInfo } from '@/components/ui/calendarDates'
import { PRIORITY, STATUS } from '@/components/ui/taskLabels'
import { useDataStore } from '@/stores/data'
import { dateWords, planningWarningText, SLOT_LABEL } from './taskText'

export const STATUS_OPTIONS: { value: Exclude<TaskStatus, 'done'>; label: string }[] = [
  { value: 'todo', label: STATUS.todo.label },
  { value: 'follow', label: STATUS.follow.label },
]

export const PRIORITY_OPTIONS: { value: Priority; label: string }[] = (
  ['urgent', 'moderate', 'low'] as const
).map((value) => ({ value, label: PRIORITY[value].label, icon: PRIORITY[value].icon }))

export const SLOT_OPTIONS: { value: Slot; label: string }[] = (
  ['morning', 'afternoon', 'none'] as const
).map((value) => ({ value, label: SLOT_LABEL[value] }))

export interface WarningLine {
  text: string
  /** The next workday to offer instead (§9.7). */
  suggestion?: { date: ISODate; label: string }
}

/** Shared reads of the creation and detail forms: today, calendar, categories, warnings. */
export function useTaskForm() {
  const data = useDataStore()
  const today = computed(() => data.ctx().today)

  const dayInfo = (date: string): DayInfo => {
    const info = data.calendar.dayInfo(date)
    if (info.kind === 'workday') return null
    const kind = info.kind === 'absence' ? 'leave' : info.kind
    return { kind, label: info.label ?? (info.kind === 'weekend' ? 'Week-end' : 'Congé') }
  }

  const categoryOptions = computed(() => [
    { value: '', label: 'Aucune', color: null },
    ...[...data.categories]
      .sort((a, b) => a.position - b.position)
      .map((c) => ({ value: c.id, label: c.name, color: c.color })),
  ])

  /**
   * §9.3, 9.6, 9.7, 9.8 for the date choice in `fields`, as sentences. `skipPast`: the past
   * date is said elsewhere (the sheet's late line).
   */
  function warnings(
    fields: Ref<Pick<Task, 'status' | 'plannedDate' | 'dueDate'>>,
    skipPast: () => boolean = () => false,
  ): Ref<WarningLine[]> {
    return computed(() => {
      const t = today.value
      const lines: WarningLine[] = planningWarnings(fields.value, t, data.calendar)
        .filter((w) => w.code !== 'follow_without_date' && !(skipPast() && w.code === 'past_date'))
        .map((w) => ({
          text: planningWarningText(w, t),
          suggestion:
            w.code === 'non_working_day'
              ? { date: w.suggestion, label: `Choisir ${dateWords(w.suggestion, t).slice(3)}` }
              : undefined,
        }))
      const due = fields.value.dueDate
      if (due && fields.value.status !== 'done') {
        const probe = { ...(fields.value as Task), id: '', deletedAt: null }
        for (const w of leaveDeadlineWarnings([probe], data.absences, t, data.calendar)) {
          lines.push({
            text: `La date limite tombe pendant votre ${w.absence.kind === 'leave' ? 'congé' : 'absence'} du ${dateWords(w.absence.startDate, t).slice(3)} au ${dateWords(w.absence.endDate, t).slice(3)}.`,
          })
        }
      }
      return lines
    })
  }

  return { data, today, dayInfo, categoryOptions, warnings }
}
