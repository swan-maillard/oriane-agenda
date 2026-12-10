import {
  addDays,
  materializeOne,
  virtualOccurrences,
  type Task,
  type TaskEvent,
  type Uuid,
} from '@oriane/domain'
import { dispatch } from '@/data/commands'
import { useDataStore } from '@/stores/data'

/** How far ahead a previewed occurrence may be opened from a view. */
const LOOKAHEAD_DAYS = 400

/** A task of the store, or a future occurrence only previewed (`virtual`). */
export function findTask(id: Uuid): (Task & { virtual?: true }) | undefined {
  const data = useDataStore()
  const found = data.tasksById.get(id)
  if (found) return found
  if (data.recurrences.length === 0) return undefined
  const today = data.ctx().today
  return virtualOccurrences(
    data.recurrences,
    data.tasks,
    today,
    addDays(today, LOOKAHEAD_DAYS),
    today,
    data.calendar,
  ).find((t) => t.id === id)
}

/** A previewed occurrence as it would be created (same deterministic id); nothing is saved. */
export function prepareOccurrence(id: Uuid): { task: Task; events: TaskEvent[] } | undefined {
  const data = useDataStore()
  if (data.tasksById.has(id)) return undefined
  const task = findTask(id)
  const rule = task && data.recurrences.find((r) => r.id === task.recurrenceId)
  if (!rule || !task.occurrenceDate || !task.plannedDate) return undefined
  return materializeOne(
    rule,
    { occurrenceDate: task.occurrenceDate, plannedDate: task.plannedDate },
    data.ctx(),
  )
}

/** The stored task; a previewed occurrence is created first (same deterministic id). */
export function ensureTask(id: Uuid): Task | undefined {
  const stored = useDataStore().tasksById.get(id)
  if (stored) return stored
  const created = prepareOccurrence(id)
  if (!created) return undefined
  dispatch('task.upsert', created)
  return created.task
}
