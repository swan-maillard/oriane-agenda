import type { RecurrenceTemplate, Task, TaskPatch } from '@oriane/domain'
import { getCurrentInstance, onBeforeUnmount, ref } from 'vue'

/** The fields the detail sheet edits in place (specs §3.4). */
export const DRAFT_KEYS = [
  'title',
  'status',
  'priority',
  'categoryId',
  'plannedDate',
  'slot',
  'dueDate',
  'description',
] as const
export type DraftKey = (typeof DRAFT_KEYS)[number]
export type Draft = Pick<Task, DraftKey>

export function draftOf(task: Task): Draft {
  return Object.fromEntries(DRAFT_KEYS.map((k) => [k, task[k]])) as Draft
}

/** The changed fields only, as a patch for `updateTask`. */
export function diffPatch(task: Task, draft: Draft): TaskPatch {
  const patch: Record<string, unknown> = {}
  for (const k of DRAFT_KEYS) if (draft[k] !== task[k]) patch[k] = draft[k]
  return patch as TaskPatch
}

/** The fields an edit of « Toutes les suivantes » carries to the recurrence's template. */
export function templateChanges(
  patch: TaskPatch,
  scope: 'one' | 'future',
): Partial<RecurrenceTemplate> {
  if (scope === 'one') return {}
  const out: Partial<RecurrenceTemplate> = {}
  if (patch.title !== undefined) out.title = patch.title.trim()
  if (patch.description !== undefined) out.description = patch.description
  if (patch.priority !== undefined) out.priority = patch.priority
  if (patch.categoryId !== undefined) out.categoryId = patch.categoryId
  if (patch.slot !== undefined) out.slot = patch.slot
  return out
}

export const AUTOSAVE_DELAY_MS = 600

export type SaveState = 'idle' | 'pending' | 'saved' | 'error'

/**
 * Debounced autosave: `schedule()` after each change, one `save()` once typing pauses;
 * `flush()` saves at once (closing the sheet). `save` returns an error message or null.
 */
export function useAutosave(save: () => string | null, delay = AUTOSAVE_DELAY_MS) {
  const state = ref<SaveState>('idle')
  const error = ref<string | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined

  function flush(): void {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    error.value = save()
    state.value = error.value ? 'error' : 'saved'
  }

  function schedule(): void {
    clearTimeout(timer)
    state.value = 'pending'
    timer = setTimeout(flush, delay)
  }

  if (getCurrentInstance()) onBeforeUnmount(flush)
  return { state, error, schedule, flush }
}
