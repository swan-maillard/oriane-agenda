import { computed, reactive, watch } from 'vue'
import { useTaskSheet } from '@/composables/useTaskSheet'

// Menu and panel state only, kept in localStorage; the density lives in the settings.
const KEY = 'agenda.shell'

type Prefs = {
  sidebarCollapsed: boolean
  /** « À planifier » beside the week; null until chosen once (open on very wide screens). */
  unplannedSide: boolean | null
  /** « À planifier » folding section on narrow screens. */
  unplannedSection: boolean
}

function load(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>
    return {
      sidebarCollapsed: saved.sidebarCollapsed === true,
      unplannedSide: typeof saved.unplannedSide === 'boolean' ? saved.unplannedSide : null,
      unplannedSection: saved.unplannedSection === true,
    }
  } catch {
    return { sidebarCollapsed: false, unplannedSide: null, unplannedSection: false }
  }
}

const prefs = reactive<Prefs>(load())

watch(prefs, (value) => localStorage.setItem(KEY, JSON.stringify(value)), { deep: true })

export function useShellPrefs() {
  return prefs
}

/** State the data and session slices drive; the shell only shows it. */
export const shellStatus = reactive({
  /** The data file could not be written; shown discreetly until a write works. */
  saveFailed: false,
  /** « Verrouiller » : set once the PIN lock is installed. */
  lock: null as (() => void) | null,
  search: '',
  filtersOpen: false,
  filtersActive: false,
})

/** « + Nouvelle tâche »: opens the quick creation of the task sheet (specs §3.3). */
export function useNewTask() {
  const sheet = useTaskSheet()
  return {
    open: computed(() => sheet.state.current.mode === 'create'),
    request: () => sheet.openCreate(),
  }
}
