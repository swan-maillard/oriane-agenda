import type { Task } from '@oriane/domain'
import { computed, shallowRef } from 'vue'
import { useToasts } from '@/components/ui/useToasts'
import { dispatch } from '@/data/commands'

export interface UndoEntry {
  /** Banner text, e.g. « Tâche terminée ». */
  label: string
  before: Task
  eventIds: string[]
}

export const UNDO_WINDOW_MS = 8000

const entry = shallowRef<UndoEntry | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

function clear(): void {
  clearTimeout(timer)
  timer = undefined
  entry.value = null
}

/** Remembers the last undoable action for 8 s; a newer one replaces it. */
export function pushUndo(next: UndoEntry): void {
  clearTimeout(timer)
  entry.value = next
  timer = setTimeout(clear, UNDO_WINDOW_MS)
  useToasts().push({
    message: next.label,
    actionLabel: 'Annuler',
    onAction: undo,
    duration: UNDO_WINDOW_MS,
  })
}

function undo(): void {
  const current = entry.value
  if (!current) return
  clear()
  dispatch('task.upsert', { task: current.before, events: [] })
  dispatch('event.undo', { eventIds: current.eventIds })
}

/** The banner reads `entry`; « Annuler » calls `undo`. Shared by the whole app. */
export function useUndo() {
  return { entry, canUndo: computed(() => entry.value !== null), undo, dismiss: clear }
}
