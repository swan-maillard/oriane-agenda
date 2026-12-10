<script setup lang="ts">
import type { DateRange } from '@oriane/domain'
import DateField from '@/components/ui/DateField.vue'
import type { DayInfo } from '@/components/ui/calendarDates'

const { legend, today, dayInfo } = defineProps<{
  legend: string
  today: string
  dayInfo?: (date: string) => DayInfo
}>()
const range = defineModel<DateRange | null>({ default: null })

function set(key: 'from' | 'to', value: string | null) {
  const next = { from: range.value?.from ?? null, to: range.value?.to ?? null, [key]: value }
  range.value = next.from === null && next.to === null ? null : next
}
</script>

<template>
  <fieldset class="filter-range">
    <legend class="filter-range__legend">{{ legend }}</legend>
    <div class="filter-range__fields">
      <DateField
        label="Du"
        :model-value="range?.from ?? null"
        :today="today"
        :day-info="dayInfo"
        @update:model-value="set('from', $event)"
      />
      <DateField
        label="Au"
        :model-value="range?.to ?? null"
        :today="today"
        :day-info="dayInfo"
        @update:model-value="set('to', $event)"
      />
    </div>
  </fieldset>
</template>

<style scoped lang="scss">
.filter-range {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.filter-range__legend {
  margin-bottom: var(--space-1);
  padding: 0;
  font-weight: var(--font-weight-bold);
}

.filter-range__fields {
  display: grid;
  gap: var(--space-2);
}
</style>
