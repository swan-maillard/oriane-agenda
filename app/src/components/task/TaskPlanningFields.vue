<script setup lang="ts">
import type { ISODate, Priority, Slot, TaskStatus } from '@oriane/domain'
import { computed, toRef, useTemplateRef } from 'vue'
import DateField from '@/components/ui/DateField.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import SelectField from '@/components/ui/SelectField.vue'
import AppButton from '@/components/ui/AppButton.vue'
import CategoryChips from './CategoryChips.vue'
import { dateShortcuts } from './dateShortcuts'
import TaskWarnings from './TaskWarnings.vue'
import { PRIORITY_OPTIONS, SLOT_OPTIONS, STATUS_OPTIONS, useTaskForm } from './useTaskForm'

/** Status, planned date and slot, category, priority: the fields shown first (specs §3.3). */
const {
  dueDate = null,
  dateError,
  showStatus = true,
  lateShown = false,
  shortcuts = false,
} = defineProps<{
  dueDate?: ISODate | null
  dateError?: string
  showStatus?: boolean
  /** The sheet says a past date in its own late line: no warning under the date. */
  lateShown?: boolean
  /** One-click dates under the date field (creation). */
  shortcuts?: boolean
}>()
const status = defineModel<TaskStatus>('status', { required: true })
const plannedDate = defineModel<ISODate | null>('plannedDate', { required: true })
const slot = defineModel<Slot>('slot', { required: true })
const categoryId = defineModel<string | null>('categoryId', { required: true })
const priority = defineModel<Priority>('priority', { required: true })

const form = useTaskForm()
const activeStatus = computed({
  get: () => (status.value === 'done' ? 'todo' : status.value),
  set: (v) => (status.value = v),
})
const category = computed({
  get: () => categoryId.value ?? '',
  set: (v: string) => (categoryId.value = v === '' ? null : v),
})
const fields = computed(() => ({
  status: status.value,
  plannedDate: plannedDate.value,
  dueDate,
}))
const lines = form.warnings(toRef(fields), () => lateShown)
// Chips while they fit on a line or two; a long list falls back to the dropdown.
const MAX_CHIPS = 8
const chips = computed(() => form.categoryOptions.value.length <= MAX_CHIPS + 1)
const quickDates = computed(() =>
  shortcuts ? dateShortcuts(form.today.value, form.data.calendar) : [],
)
const plannedField = useTemplateRef<InstanceType<typeof DateField>>('plannedField')

/** §9.2 a follow-up needs a date: the calendar opens to ask for it. */
defineExpose({ askPlannedDate: () => plannedField.value?.show() })
</script>

<template>
  <div class="task-planning">
    <div class="task-planning__row">
      <SegmentedControl
        v-if="showStatus && status !== 'done'"
        v-model="activeStatus"
        label="Statut"
        :options="STATUS_OPTIONS"
      />
      <SegmentedControl v-model="priority" label="Priorité" :options="PRIORITY_OPTIONS" />
    </div>
    <div class="task-planning__row">
      <div class="task-planning__date">
        <DateField
          ref="plannedField"
          v-model="plannedDate"
          :label="status === 'follow' ? 'Date de vérification' : 'Date prévue'"
          :today="form.today.value"
          :day-info="form.dayInfo"
          :error="dateError"
        />
        <div v-if="quickDates.length" class="task-planning__quick">
          <AppButton
            v-for="q in quickDates"
            :key="q.date"
            variant="ghost"
            size="sm"
            :aria-label="`${q.label} : ${q.words}`"
            :aria-pressed="plannedDate === q.date"
            @click="plannedDate = q.date"
          >
            {{ q.label }}
          </AppButton>
        </div>
      </div>
      <SegmentedControl v-model="slot" label="Moment de la journée" :options="SLOT_OPTIONS" />
    </div>
    <TaskWarnings :lines="lines" @pick="plannedDate = $event" />
    <CategoryChips v-if="chips" v-model="category" :options="form.categoryOptions.value" />
    <SelectField
      v-else
      v-model="category"
      label="Catégorie"
      :options="form.categoryOptions.value"
    />
  </div>
</template>

<style scoped lang="scss">
.task-planning {
  display: grid;
  gap: var(--space-4);
}

.task-planning__date {
  flex: 1 1 14rem;
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.task-planning__quick {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);

  [aria-pressed='true'] {
    background: var(--color-pressed);
    font-weight: var(--font-weight-bold);
  }
}

// Controls keep their natural width side by side and wrap rather than clip; the date takes the rest.
.task-planning__row {
  display: flex;
  flex-wrap: wrap;
  align-items: start;
  gap: var(--space-4) var(--space-6);
}
</style>
