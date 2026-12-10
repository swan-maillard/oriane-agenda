<script setup lang="ts">
import {
  planningWarnings,
  quickPostponeOptions,
  type ISODate,
  type Slot,
  type Uuid,
} from '@oriane/domain'
import { computed, ref, useId, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useTaskActions } from '@/composables/useTaskActions'
import { errorMessage } from '@/data/messages'
import TaskWarnings from './TaskWarnings.vue'
import { ensureTask, findTask } from './taskLookup'
import { dateWords } from './taskText'
import { SLOT_OPTIONS, useTaskForm } from './useTaskForm'

/** The report button (specs §6.5): quick choices, or a date of one's own; due date untouched. */
const { open, taskId } = defineProps<{ open: boolean; taskId: Uuid | null }>()
const emit = defineEmits<{ close: [] }>()

const ctx = useTaskForm()
const actions = useTaskActions()
const formId = useId()
const task = computed(() => (taskId ? findTask(taskId) : undefined))
const picking = ref(false)
const date = ref<ISODate | null>(null)
const slot = ref<Slot>('none')
const error = ref<string>()

const options = computed(() =>
  quickPostponeOptions(ctx.today.value, ctx.data.calendar)
    .filter((o) => o.date !== null)
    .map((o) => ({ ...o, hint: dateWords(o.date as ISODate, ctx.today.value).slice(3) })),
)
const fields = computed(() => ({
  status: task.value?.status ?? 'todo',
  plannedDate: date.value,
  dueDate: task.value?.dueDate ?? null,
}))
const lines = ctx.warnings(fields)

watch(
  () => open,
  (isOpen) => {
    if (!isOpen) return
    picking.value = false
    date.value = null
    slot.value = task.value?.slot ?? 'none'
    error.value = undefined
  },
)

function move(target: { date: ISODate | null; slot: Slot }): void {
  if (!taskId || !ensureTask(taskId)) return emit('close')
  const result = actions.postponeTask(taskId, target, 'menu')
  if ('error' in result) error.value = errorMessage(result.error)
  else emit('close')
}

/** §9.6: a quick choice past the due date opens the date form, warning shown, to confirm. */
function pickQuick(o: { date: ISODate | null; slot: Slot | null }): void {
  const target = { date: o.date, slot: o.slot ?? task.value?.slot ?? 'none' }
  const late = planningWarnings(
    {
      status: task.value?.status ?? 'todo',
      plannedDate: o.date,
      dueDate: task.value?.dueDate ?? null,
    },
    ctx.today.value,
    ctx.data.calendar,
  ).some((w) => w.code === 'after_due')
  if (!late) return move(target)
  date.value = target.date
  slot.value = target.slot
  picking.value = true
}

function save(): void {
  if (!date.value) {
    error.value = 'Choisissez une date.'
    return
  }
  move({ date: date.value, slot: slot.value })
}
</script>

<template>
  <DialogSheet :open="open" title="Reporter" size="sm" @update:open="$event || emit('close')">
    <p v-if="task" class="task-dialog-subject">{{ task.title }}</p>
    <ul class="postpone-dialog__options">
      <li v-for="o in options" :key="o.key">
        <button type="button" class="postpone-dialog__option" @click="pickQuick(o)">
          <span class="postpone-dialog__label">{{ o.label }}</span>
          <span class="postpone-dialog__hint">{{ o.hint }}</span>
        </button>
      </li>
      <li>
        <button
          type="button"
          class="postpone-dialog__option"
          :aria-expanded="picking"
          @click="picking = !picking"
        >
          <span class="postpone-dialog__label">Choisir une date</span>
        </button>
      </li>
    </ul>
    <form
      v-if="picking"
      :id="formId"
      class="postpone-dialog__pick"
      novalidate
      @submit.prevent="save"
    >
      <DateField
        v-model="date"
        label="Nouvelle date"
        :today="ctx.today.value"
        :day-info="ctx.dayInfo"
        :error="error"
      />
      <TaskWarnings :lines="lines" @pick="date = $event" />
      <SegmentedControl v-model="slot" label="Moment de la journée" :options="SLOT_OPTIONS" />
    </form>
    <p v-else-if="error" class="postpone-dialog__error" role="alert">{{ error }}</p>
    <template v-if="picking" #footer>
      <AppButton type="submit" :form="formId">Reporter</AppButton>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
.task-dialog-subject {
  margin: 0;
  color: var(--color-text-muted);
  overflow-wrap: break-word;
}

.postpone-dialog__options {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.postpone-dialog__option {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-1) var(--space-3);
  width: 100%;
  min-height: var(--control-height);
  padding: var(--space-2) var(--space-3);
  border: var(--border-thin) solid var(--color-hairline);
  border-radius: var(--radius-md);
  background: var(--color-surface-raised);
  color: var(--color-text);
  font: inherit;
  text-align: start;
  cursor: pointer;

  &:hover {
    background-image: linear-gradient(var(--color-hover), var(--color-hover));
  }
}

.postpone-dialog__label {
  font-weight: var(--font-weight-medium);
}

.postpone-dialog__hint {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.postpone-dialog__pick {
  display: grid;
  gap: var(--space-4);
}

.postpone-dialog__error {
  margin: 0;
  color: var(--color-danger-ink);
}
</style>
