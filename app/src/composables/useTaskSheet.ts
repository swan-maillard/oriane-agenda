import { reactive, readonly } from 'vue'
import type { ISODate, Priority, Slot, TaskStatus, Uuid } from '@oriane/domain'

/** What « Nouvelle tâche » or a « + » in a view pre-fills (specs §3.3). */
export interface NewTaskDefaults {
  plannedDate?: ISODate | null
  slot?: Slot
  status?: TaskStatus
  priority?: Priority
  categoryId?: Uuid | null
}

type SheetState =
  | { mode: 'closed' }
  | { mode: 'create'; defaults: NewTaskDefaults }
  | { mode: 'edit'; taskId: Uuid }

const state = reactive<{ current: SheetState }>({ current: { mode: 'closed' } })

/** The one task sheet of the app: views ask, the sheet component (mounted once) answers. */
export function useTaskSheet() {
  return {
    state: readonly(state),
    openTask: (taskId: Uuid) => (state.current = { mode: 'edit', taskId }),
    openCreate: (defaults: NewTaskDefaults = {}) => (state.current = { mode: 'create', defaults }),
    close: () => (state.current = { mode: 'closed' }),
  }
}
