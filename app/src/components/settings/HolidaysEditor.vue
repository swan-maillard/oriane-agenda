<script setup lang="ts">
import { formatLongDate, type ISODate } from '@oriane/domain'
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useSettingsActions } from '@/composables/useEntityActions'
import { useDataStore } from '@/stores/data'
import { addHoliday, holidayRows, removeHoliday } from './settingsModel'

const data = useDataStore()
const settings = useSettingsActions()
const today = computed(() => data.ctx().today)
const thisYear = computed(() => Number(today.value.slice(0, 4)))
const year = ref(String(thisYear.value))
const rows = computed(() => holidayRows(Number(year.value), data.settings))
const newDate = ref<ISODate | null>(null)

function patch(next: { extraHolidays: ISODate[]; removedHolidays: ISODate[] }) {
  settings.set({ extraHolidays: next.extraHolidays, removedHolidays: next.removedHolidays })
}
function add() {
  if (!newDate.value) return
  patch(addHoliday(data.settings, newDate.value))
  newDate.value = null
}
</script>

<template>
  <div class="holidays">
    <SegmentedControl
      v-model="year"
      label="Année"
      :options="[thisYear, thisYear + 1].map((y) => ({ value: String(y), label: String(y) }))"
    />
    <ul class="holidays__list">
      <li v-for="h in rows" :key="h.date" class="holidays__row" :class="{ 'is-off': h.removed }">
        <span>
          {{ h.name }}, {{ formatLongDate(h.date, today) }}
          <em v-if="h.removed">(travaillé)</em>
        </span>
        <AppButton
          v-if="h.removed"
          variant="ghost"
          size="sm"
          @click="patch(addHoliday(data.settings, h.date))"
          >Rétablir<span class="visually-hidden"> : {{ h.name }}</span></AppButton
        >
        <AppButton
          v-else
          variant="ghost"
          size="sm"
          @click="patch(removeHoliday(data.settings, h.date))"
          >Retirer<span class="visually-hidden"> : {{ h.name }}</span></AppButton
        >
      </li>
    </ul>
    <div class="holidays__add">
      <DateField v-model="newDate" label="Ajouter un jour férié" :today="today" />
      <AppButton variant="secondary" :disabled="!newDate" @click="add">Ajouter</AppButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
.holidays {
  display: grid;
  gap: var(--space-3);
  justify-items: start;
}

.holidays__list {
  display: grid;
  gap: var(--space-1);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.holidays__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-md);

  &.is-off {
    color: var(--color-text-muted);
  }
}

.holidays__add {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-2);
}
</style>
