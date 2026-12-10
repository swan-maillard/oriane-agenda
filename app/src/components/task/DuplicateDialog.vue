<script setup lang="ts">
import type { ISODate, Slot, Uuid } from '@oriane/domain'
import { computed, ref, useId, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useToasts } from '@/components/ui/useToasts'
import { useTaskActions } from '@/composables/useTaskActions'
import { useTaskSheet } from '@/composables/useTaskSheet'
import { errorMessage } from '@/data/messages'
import TaskWarnings from './TaskWarnings.vue'
import { findTask } from './taskLookup'
import { SLOT_OPTIONS, useTaskForm } from './useTaskForm'

/** §9.12 duplicate: a new task to do, with a new date or left in « À planifier ». */
const { open, taskId } = defineProps<{ open: boolean; taskId: Uuid | null }>()
const emit = defineEmits<{ close: [] }>()

const ctx = useTaskForm()
const actions = useTaskActions()
const sheet = useTaskSheet()
const formId = useId()
const task = computed(() => (taskId ? findTask(taskId) : undefined))
const date = ref<ISODate | null>(null)
const slot = ref<Slot>('none')
const error = ref<string>()
const fields = computed(() => ({ status: 'todo' as const, plannedDate: date.value, dueDate: null }))
const lines = ctx.warnings(fields)

watch(
  () => open,
  (isOpen) => {
    if (!isOpen) return
    date.value = null
    slot.value = 'none'
    error.value = undefined
  },
)

function save(): void {
  if (!taskId) return emit('close')
  const result = actions.duplicateTask(taskId, { plannedDate: date.value, slot: slot.value })
  if ('error' in result) {
    error.value = errorMessage(result.error)
    return
  }
  emit('close')
  useToasts().push({
    message: 'Tâche dupliquée',
    actionLabel: 'Ouvrir',
    onAction: () => sheet.openTask(result.task.id),
  })
}
</script>

<template>
  <DialogSheet :open="open" title="Dupliquer" size="sm" @update:open="$event || emit('close')">
    <form :id="formId" class="duplicate-dialog" novalidate @submit.prevent="save">
      <p v-if="task" class="task-dialog-subject">{{ task.title }}</p>
      <DateField
        v-model="date"
        label="Date prévue de la copie (facultatif)"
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
      <AppButton type="submit" :form="formId">Dupliquer</AppButton>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
.duplicate-dialog {
  display: grid;
  gap: var(--space-4);
}

.task-dialog-subject {
  margin: 0;
  color: var(--color-text-muted);
  overflow-wrap: break-word;
}
</style>
