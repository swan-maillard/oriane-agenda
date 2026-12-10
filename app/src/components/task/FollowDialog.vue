<script setup lang="ts">
import type { ISODate, Slot, Uuid } from '@oriane/domain'
import { computed, ref, useId, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import TextArea from '@/components/ui/TextArea.vue'
import { useTaskActions } from '@/composables/useTaskActions'
import { errorMessage } from '@/data/messages'
import TaskWarnings from './TaskWarnings.vue'
import { ensureTask, findTask } from './taskLookup'
import { SLOT_OPTIONS, useTaskForm } from './useTaskForm'

/**
 * « Suivre » (specs §4.4) and « Relance effectuée » / « Vérification effectuée » (§4.5): a date
 * to check again, an optional slot and comment; a follow-up may also end here.
 */
const { open, taskId, mode } = defineProps<{
  open: boolean
  taskId: Uuid | null
  mode: 'follow' | 'reminder'
}>()
const emit = defineEmits<{ close: [] }>()

const ctx = useTaskForm()
const actions = useTaskActions()
const formId = useId()
const task = computed(() => (taskId ? findTask(taskId) : undefined))
const kind = ref<'reminder' | 'check'>('reminder')
const date = ref<ISODate | null>(null)
const slot = ref<Slot>('none')
const comment = ref('')
const error = ref<string>()

const KINDS = [
  { value: 'reminder' as const, label: 'Relance effectuée' },
  { value: 'check' as const, label: 'Vérification effectuée' },
]
const title = computed(() => (mode === 'follow' ? 'Suivre' : 'Relance ou vérification'))
const fields = computed(() => ({
  status: 'follow' as const,
  plannedDate: date.value,
  dueDate: task.value?.dueDate ?? null,
}))
const lines = ctx.warnings(fields)

watch(
  () => open,
  (isOpen) => {
    if (!isOpen) return
    kind.value = 'reminder'
    date.value = null
    slot.value = task.value?.slot ?? 'none'
    comment.value = ''
    error.value = undefined
  },
)

function done(result: { error: string } | object): void {
  if ('error' in result) error.value = errorMessage(result.error)
  else emit('close')
}

function save(): void {
  if (!taskId || !ensureTask(taskId)) return emit('close')
  if (!date.value) {
    error.value = 'Choisissez une date de vérification.'
    return
  }
  const opts = { date: date.value, slot: slot.value, comment: comment.value.trim() || null }
  done(
    mode === 'follow'
      ? actions.followTask(taskId, opts)
      : actions.logFollowUp(taskId, { ...opts, kind: kind.value }),
  )
}

function finish(): void {
  if (!taskId || !ensureTask(taskId)) return emit('close')
  done(actions.completeTask(taskId, comment.value.trim() || null))
}
</script>

<template>
  <DialogSheet :open="open" :title="title" size="sm" @update:open="$event || emit('close')">
    <form :id="formId" class="follow-dialog" novalidate @submit.prevent="save">
      <p v-if="task" class="task-dialog-subject">{{ task.title }}</p>
      <SegmentedControl
        v-if="mode === 'reminder'"
        v-model="kind"
        label="Ce que vous avez fait"
        hide-label
        :options="KINDS"
      />
      <DateField
        v-model="date"
        label="Prochaine vérification"
        :today="ctx.today.value"
        :day-info="ctx.dayInfo"
        :error="error"
      />
      <TaskWarnings :lines="lines" @pick="date = $event" />
      <SegmentedControl v-model="slot" label="Moment de la journée" :options="SLOT_OPTIONS" />
      <TextArea v-model="comment" label="Commentaire (facultatif)" :rows="2" />
    </form>
    <template #footer>
      <AppButton v-if="mode === 'reminder'" variant="secondary" @click="finish">
        Terminer le suivi
      </AppButton>
      <AppButton type="submit" :form="formId">
        {{ mode === 'follow' ? 'Suivre' : 'Programmer la vérification' }}
      </AppButton>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
.follow-dialog {
  display: grid;
  gap: var(--space-4);
}

.task-dialog-subject {
  margin: 0;
  color: var(--color-text-muted);
  overflow-wrap: break-word;
}
</style>
