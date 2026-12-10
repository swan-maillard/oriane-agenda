<script setup lang="ts">
import { computed } from 'vue'
import CheckboxField from '@/components/ui/CheckboxField.vue'
import DateField from '@/components/ui/DateField.vue'
import SelectField from '@/components/ui/SelectField.vue'
import { FREQUENCY_OPTIONS, usesWeekdays, WEEKDAYS, type RecurrenceForm } from './recurrenceForm'
import { useTaskForm } from './useTaskForm'

/** The fields of a repetition (specs §6.7): frequency, days, start and end, non-working days. */
const form = defineModel<RecurrenceForm>({ required: true })
const { error, lockStart = false } = defineProps<{ error?: string; lockStart?: boolean }>()
const ctx = useTaskForm()

const frequency = computed({
  get: () => form.value.frequency,
  set: (v: string) => (form.value.frequency = v as RecurrenceForm['frequency']),
})
const monthDay = computed({
  get: () => String(form.value.monthDay ?? 1),
  set: (v: string) => (form.value.monthDay = Number(v)),
})
const startDate = computed({
  get: () => form.value.startDate,
  set: (v: string | null) => (form.value.startDate = v ?? ctx.today.value),
})
const monthDays = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: `Le ${i + 1}`,
}))
const NON_WORKING = [
  { value: 'postpone', label: 'Reporter au jour travaillé suivant' },
  { value: 'skip', label: 'Ne pas créer cette occurrence' },
]
const nonWorking = computed({
  get: () => form.value.nonWorkingRule,
  set: (v: string) => (form.value.nonWorkingRule = v === 'skip' ? 'skip' : 'postpone'),
})

function toggleDay(day: number, on: boolean): void {
  const days = form.value.weekdays.filter((d) => d !== day)
  form.value.weekdays = on ? [...days, day] : days
}
</script>

<template>
  <div class="recurrence-fields">
    <SelectField v-model="frequency" label="Répétition" :options="FREQUENCY_OPTIONS" />
    <template v-if="form.frequency !== 'none'">
      <fieldset v-if="usesWeekdays(form.frequency)" class="recurrence-fields__days">
        <legend class="recurrence-fields__legend">Jours</legend>
        <CheckboxField
          v-for="day in WEEKDAYS"
          :key="day.value"
          :model-value="form.weekdays.includes(day.value)"
          :label="day.label"
          @update:model-value="toggleDay(day.value, $event)"
        />
      </fieldset>
      <SelectField
        v-if="form.frequency === 'monthly'"
        v-model="monthDay"
        label="Jour du mois"
        :options="monthDays"
      />
      <div class="recurrence-fields__row">
        <DateField
          v-if="!lockStart"
          v-model="startDate"
          label="À partir du"
          :today="ctx.today.value"
          :day-info="ctx.dayInfo"
        />
        <DateField
          v-model="form.endDate"
          label="Jusqu'au (facultatif)"
          placeholder="Sans fin"
          :today="ctx.today.value"
          :day-info="ctx.dayInfo"
        />
      </div>
      <SelectField
        v-model="nonWorking"
        label="Si le jour n'est pas travaillé"
        :options="NON_WORKING"
      />
    </template>
    <p v-if="error" class="recurrence-fields__error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped lang="scss">
.recurrence-fields {
  display: grid;
  gap: var(--space-4);
}

.recurrence-fields__days {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  margin: 0;
  padding: 0;
  border: 0;
}

.recurrence-fields__legend {
  width: 100%;
  margin-bottom: var(--space-1);
  padding: 0;
  font-weight: var(--font-weight-medium);
}

.recurrence-fields__row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  gap: var(--space-4);
}

.recurrence-fields__error {
  margin: 0;
  color: var(--color-danger-ink);
  font-size: var(--font-size-sm);
}
</style>
