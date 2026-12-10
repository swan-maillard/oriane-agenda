import type { Uuid } from '@oriane/domain'
import { useRecurrenceActions } from '@/composables/useEntityActions'
import { useTaskActions } from '@/composables/useTaskActions'
import { dispatch } from '@/data/commands'
import { useDataStore } from '@/stores/data'
import {
  attachToRule,
  firstOccurrence,
  formError,
  ruleFromForm,
  type RecurrenceForm,
} from './recurrenceForm'

/** Turns a one-off task into the first occurrence of a new recurrence (specs §8.3). */
export function useRecurrenceSetup() {
  const data = useDataStore()
  const actions = useTaskActions()
  const recurrences = useRecurrenceActions()

  /** Returns an error message, or null once the rule is saved. */
  function start(taskId: Uuid, form: RecurrenceForm): string | null {
    const invalid = formError(form)
    if (invalid) return invalid
    const task = data.tasksById.get(taskId)
    if (!task) return "Cette tâche n'existe plus."
    const rule = ruleFromForm(form, task, data.ctx())
    const occ = firstOccurrence(rule, data.calendar)
    if (!occ) return 'Aucune date ne correspond à cette répétition.'
    if (occ.plannedDate !== task.plannedDate) {
      actions.updateTask(taskId, { plannedDate: occ.plannedDate })
    }
    recurrences.upsert(rule)
    const current = data.tasksById.get(taskId) ?? task
    dispatch('task.upsert', { task: attachToRule(current, rule, occ, new Date()), events: [] })
    return null
  }

  return { start }
}
