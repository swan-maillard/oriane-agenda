<script setup lang="ts">
import { computed } from 'vue'
import { NO_CATEGORY, type Priority, type TaskStatus } from '@oriane/domain'
import { shellStatus } from '@/components/shell/useShellPrefs'
import AppButton from '@/components/ui/AppButton.vue'
import CheckboxField from '@/components/ui/CheckboxField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import type { DayInfo } from '@/components/ui/calendarDates'
import { PRIORITY, STATUS } from '@/components/ui/taskLabels'
import { useDataStore } from '@/stores/data'
import { useFiltersStore } from '@/stores/filters'
import FilterCheckGroup from './FilterCheckGroup.vue'
import FilterDateRange from './FilterDateRange.vue'

const store = useFiltersStore()
const data = useDataStore()

const statuses = (Object.keys(STATUS) as TaskStatus[]).map((v) => ({
  value: v,
  label: STATUS[v].label,
}))
const priorities = (Object.keys(PRIORITY) as Priority[]).map((v) => ({
  value: v,
  label: PRIORITY[v].label,
}))
const categories = computed(() => [
  ...data.categories.map((c) => ({ value: c.id as string, label: c.name })),
  { value: NO_CATEGORY as string, label: 'Sans catégorie' },
])
const today = computed(() => data.ctx().today)

function dayInfo(date: string): DayInfo {
  const info = data.calendar.dayInfo(date)
  if (info.kind === 'workday') return null
  return { kind: info.kind === 'absence' ? 'leave' : info.kind, label: info.label ?? '' }
}

function set<K extends 'overdue' | 'undated'>(key: K, value: boolean) {
  store.filters = { ...store.filters, [key]: value }
}
</script>

<template>
  <DialogSheet v-model:open="shellStatus.filtersOpen" title="Filtres" side>
    <FilterCheckGroup
      legend="Statut"
      :options="statuses"
      :selected="store.filters.status"
      @toggle="(v, on) => store.toggle('status', v, on)"
    />
    <FilterCheckGroup
      legend="Priorité"
      :options="priorities"
      :selected="store.filters.priority"
      @toggle="(v, on) => store.toggle('priority', v, on)"
    />
    <FilterCheckGroup
      legend="Catégorie"
      :options="categories"
      :selected="store.filters.categoryIds"
      @toggle="(v, on) => store.toggle('categoryIds', v, on)"
    />
    <FilterDateRange
      v-model="store.filters.planned"
      legend="Date prévue"
      :today="today"
      :day-info="dayInfo"
    />
    <FilterDateRange
      v-model="store.filters.due"
      legend="Date limite"
      :today="today"
      :day-info="dayInfo"
    />
    <FilterDateRange
      v-model="store.filters.done"
      legend="Date de réalisation"
      :today="today"
      :day-info="dayInfo"
    />
    <CheckboxField
      label="En retard"
      :model-value="store.filters.overdue"
      @update:model-value="set('overdue', $event)"
    />
    <CheckboxField
      label="Sans date prévue"
      :model-value="store.filters.undated"
      @update:model-value="set('undated', $event)"
    />
    <template #footer>
      <AppButton variant="ghost" :disabled="!store.active" @click="store.reset()">
        Tout effacer
      </AppButton>
      <AppButton @click="shellStatus.filtersOpen = false">Fermer</AppButton>
    </template>
  </DialogSheet>
</template>
