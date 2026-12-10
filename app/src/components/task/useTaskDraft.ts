import type { Task, TaskEvent, TaskPatch, Uuid } from '@oriane/domain'
import { reactive, ref, watch, type Ref } from 'vue'
import { useRecurrenceActions } from '@/composables/useEntityActions'
import { useTaskActions } from '@/composables/useTaskActions'
import { errorMessage } from '@/data/messages'
import {
  DRAFT_KEYS,
  diffPatch,
  draftOf,
  templateChanges,
  useAutosave,
  type Draft,
} from './taskDraft'

/**
 * The sheet's editable copy of a task, saved on its own (specs §3.4). A change made elsewhere
 * (a dialog, another view) reaches the fields the user has not touched.
 */
export function useTaskDraft(task: Ref<Task | undefined>, onSaved: (events: TaskEvent[]) => void) {
  const actions = useTaskActions()
  const recurrences = useRecurrenceActions()
  const draft = reactive<Draft>(draftOf(task.value ?? ({} as Task)))
  const scope = ref<'one' | 'future'>('one')
  const titleError = ref<string>()
  const dateError = ref<string>()

  function save(): string | null {
    const t = task.value
    if (!t) return null
    const patch: TaskPatch = diffPatch(t, draft)
    titleError.value = dateError.value = undefined
    if (patch.title !== undefined && patch.title.trim() === '') {
      delete patch.title
      titleError.value = errorMessage('title_required')
    }
    if (draft.status === 'follow' && draft.plannedDate === null) {
      delete patch.status
      dateError.value = 'Choisissez une date de vérification.'
    }
    if (Object.keys(patch).length === 0) return titleError.value ?? dateError.value ?? null
    const result = actions.updateTask(t.id, patch)
    if ('error' in result) return errorMessage(result.error)
    onSaved(result.events)
    const template = templateChanges(patch, scope.value)
    if (Object.keys(template).length > 0 && t.recurrenceId && t.occurrenceDate) {
      recurrences.editFuture(t.recurrenceId, t.occurrenceDate, { template })
    }
    return titleError.value ?? dateError.value ?? null
  }

  const autosave = useAutosave(save)

  function reset(id: Uuid | undefined): void {
    if (!task.value || task.value.id !== id) return
    Object.assign(draft, draftOf(task.value))
    scope.value = 'one'
    titleError.value = dateError.value = undefined
    autosave.state.value = 'idle'
  }

  watch(task, (t, old) => {
    if (!t || !old || t.id !== old.id) return
    for (const k of DRAFT_KEYS)
      if (draft[k] === old[k]) (draft as Record<string, unknown>)[k] = t[k]
  })

  watch(draft, () => {
    if (task.value && Object.keys(diffPatch(task.value, draft)).length > 0) autosave.schedule()
  })

  return { draft, scope, titleError, dateError, autosave, reset }
}
