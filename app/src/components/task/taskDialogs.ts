import type { Uuid } from '@oriane/domain'
import { reactive, readonly } from 'vue'

/** The small task dialogs (specs §4.4, §4.5, §6.5, §9.11, §9.12), one open at a time. */
export type TaskDialogKind = 'follow' | 'reminder' | 'postpone' | 'reopen' | 'duplicate'

const state = reactive<{ kind: TaskDialogKind | null; taskId: Uuid | null }>({
  kind: null,
  taskId: null,
})

export function useTaskDialogs() {
  return {
    state: readonly(state),
    open(kind: TaskDialogKind, taskId: Uuid): void {
      state.kind = kind
      state.taskId = taskId
    },
    close(): void {
      state.kind = null
    },
  }
}
