import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import {
  activeFilterCount,
  emptyFilters,
  filterTasks,
  type Task,
  type TaskFilters,
} from '@oriane/domain'
import { shellStatus } from '@/components/shell/useShellPrefs'
import { useDataStore } from './data'

type ListKey = 'status' | 'priority' | 'categoryIds'

/** Combinable filters, shared by every view and kept for the session only (specs §7.11, §9.18). */
export const useFiltersStore = defineStore('filters', () => {
  const filters = ref<TaskFilters>(emptyFilters())
  const count = computed(() => activeFilterCount(filters.value))
  const active = computed(() => count.value > 0)

  // The top bar's « Filtres » button shows the dot; the panel opens from the same button.
  watch(active, (on) => (shellStatus.filtersActive = on), { immediate: true })

  function apply(tasks: readonly Task[]): Task[] {
    if (!active.value) return tasks.filter((t) => t.deletedAt === null)
    const data = useDataStore()
    return filterTasks(tasks, filters.value, {
      today: data.ctx().today,
      categories: data.categories,
    })
  }

  function reset() {
    filters.value = emptyFilters()
  }

  /** Adds or removes one value of a list criterion. */
  function toggle<K extends ListKey>(key: K, value: TaskFilters[K][number], on: boolean) {
    const list = filters.value[key] as TaskFilters[K][number][]
    const rest = list.filter((v) => v !== value)
    filters.value = { ...filters.value, [key]: on ? [...rest, value] : rest }
  }

  return { filters, count, active, apply, reset, toggle }
})
