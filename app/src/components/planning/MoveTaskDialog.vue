<script setup lang="ts">
import { formatLongDate, planningWarnings, type ISODate, type Slot } from '@oriane/domain'
import { computed, nextTick, ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useDataStore } from '@/stores/data'
import { pickerDayInfo } from './offDays'
import { moveRequest } from './moveDialog'
import { useMoveTask } from './moveTask'
import { SLOT_OPTIONS } from './slots'

const data = useDataStore()
const mover = useMoveTask()
const date = ref<ISODate | null>(null)
const slot = ref<Slot>('none')
const today = computed(() => data.ctx().today)

const open = computed({
  get: () => moveRequest.value !== null,
  set: (v) => {
    if (!v) moveRequest.value = null
  },
})

watch(moveRequest, (req) => {
  if (!req) return
  date.value = req.task.plannedDate
  slot.value = req.task.slot
})

const warnings = computed(() => {
  const req = moveRequest.value
  if (!req || !date.value) return []
  const long = (d: ISODate) => formatLongDate(d, today.value)
  return planningWarnings(
    { status: req.task.status, plannedDate: date.value, dueDate: req.task.dueDate },
    today.value,
    data.calendar,
  ).map((w) => {
    if (w.code === 'past_date') return 'Cette date est déjà passée.'
    if (w.code === 'after_due') return `Après la date limite du ${long(w.dueDate)}.`
    if (w.code === 'non_working_day')
      return `Jour non travaillé. Prochain jour travaillé : ${long(w.suggestion)}.`
    return ''
  })
})

async function submit(target: ISODate | null) {
  const req = moveRequest.value
  if (!req) return
  // Compared with the stored date, not the shown one: a late task moved to today is a report.
  const from = { date: req.task.plannedDate, slot: req.task.slot }
  const to = { date: target, slot: target ? slot.value : req.task.slot, index: Infinity }
  if (to.date === from.date && to.slot === from.slot) {
    moveRequest.value = null
    return
  }
  if (!mover.move(req.task, from, to, { source: req.source(), target: [] })) return
  moveRequest.value = null
  await nextTick()
  document
    .querySelector<HTMLElement>(`[data-drag-id="${req.task.id}"] [aria-haspopup="menu"]`)
    ?.focus()
}
</script>

<template>
  <DialogSheet v-model:open="open" title="Déplacer la tâche" size="sm">
    <form id="move-task" class="move-task" @submit.prevent="submit(date)">
      <p class="move-task__title">{{ moveRequest?.task.title }}</p>
      <DateField
        v-model="date"
        label="Date prévue"
        :today="today"
        :day-info="pickerDayInfo(data.calendar)"
      />
      <SegmentedControl v-model="slot" label="Moment de la journée" :options="SLOT_OPTIONS" />
      <ul v-if="warnings.length" class="move-task__warnings">
        <li v-for="w in warnings" :key="w">{{ w }}</li>
      </ul>
    </form>
    <template #footer>
      <AppButton
        v-if="moveRequest?.task.status === 'todo' && moveRequest.task.plannedDate"
        variant="ghost"
        @click="submit(null)"
        >Mettre à planifier</AppButton
      >
      <AppButton type="submit" form="move-task" :disabled="!date">Déplacer</AppButton>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
.move-task {
  display: grid;
  gap: var(--space-4);
}

.move-task__title {
  font-weight: var(--font-weight-medium);
  overflow-wrap: break-word;
}

.move-task__warnings {
  margin: 0;
  padding-inline-start: var(--space-5);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
