<script setup lang="ts">
import type { ISODate, Slot, Uuid } from '@oriane/domain'
import { computed, ref, useId, useTemplateRef, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useTaskActions } from '@/composables/useTaskActions'
import { errorMessage } from '@/data/messages'
import TaskWarnings from './TaskWarnings.vue'
import { findTask } from './taskLookup'
import { SLOT_OPTIONS, STATUS_OPTIONS, useTaskForm } from './useTaskForm'

/** §9.11 reopen a finished task: its new status and, optionally, a new date (required to follow). */
const { open, taskId } = defineProps<{ open: boolean; taskId: Uuid | null }>()
const emit = defineEmits<{ close: [] }>()

const ctx = useTaskForm()
const actions = useTaskActions()
const formId = useId()
const task = computed(() => (taskId ? findTask(taskId) : undefined))
const status = ref<'todo' | 'follow'>('todo')
const date = ref<ISODate | null>(null)
const slot = ref<Slot>('none')
const error = ref<string>()
const dateField = useTemplateRef<InstanceType<typeof DateField>>('dateField')

const fields = computed(() => ({
  status: status.value,
  plannedDate: date.value,
  dueDate: task.value?.dueDate ?? null,
}))
const lines = ctx.warnings(fields)

watch(
  () => open,
  (isOpen) => {
    if (!isOpen) return
    status.value = 'todo'
    date.value = task.value?.plannedDate ?? null
    slot.value = task.value?.slot ?? 'none'
    error.value = undefined
  },
)

function save(): void {
  if (!taskId) return emit('close')
  if (status.value === 'follow' && !date.value) {
    error.value = 'Choisissez une date de vérification.'
    void dateField.value?.show()
    return
  }
  const result = actions.reopenTask(taskId, {
    status: status.value,
    plannedDate: date.value,
    slot: date.value ? slot.value : 'none',
  })
  if ('error' in result) error.value = errorMessage(result.error)
  else emit('close')
}
</script>

<template>
  <DialogSheet
    :open="open"
    title="Rouvrir la tâche"
    size="sm"
    @update:open="$event || emit('close')"
  >
    <form :id="formId" class="reopen-dialog" novalidate @submit.prevent="save">
      <p v-if="task" class="task-dialog-subject">{{ task.title }}</p>
      <SegmentedControl v-model="status" label="Nouveau statut" :options="STATUS_OPTIONS" />
      <DateField
        ref="dateField"
        v-model="date"
        :label="status === 'follow' ? 'Date de vérification' : 'Date prévue (facultatif)'"
        placeholder="À planifier"
        :today="ctx.today.value"
        :day-info="ctx.dayInfo"
        :error="error"
      />
      <TaskWarnings :lines="lines" @pick="date = $event" />
      <SegmentedControl
        v-if="date"
        v-model="slot"
        label="Moment de la journée"
        :options="SLOT_OPTIONS"
      />
    </form>
    <template #footer>
      <AppButton type="submit" :form="formId">Rouvrir</AppButton>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
.reopen-dialog {
  display: grid;
  gap: var(--space-4);
}

.task-dialog-subject {
  margin: 0;
  color: var(--color-text-muted);
  overflow-wrap: break-word;
}
</style>
