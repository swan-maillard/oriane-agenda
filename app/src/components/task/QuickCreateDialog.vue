<script setup lang="ts">
import type { ISODate, Priority, Slot, TaskStatus } from '@oriane/domain'
import { computed, reactive, ref, useId, useTemplateRef, watch } from 'vue'
import type { NewTaskDefaults } from '@/composables/useTaskSheet'
import { useTaskActions } from '@/composables/useTaskActions'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import TextArea from '@/components/ui/TextArea.vue'
import TextField from '@/components/ui/TextField.vue'
import { errorMessage } from '@/data/messages'
import RecurrenceFields from './RecurrenceFields.vue'
import TaskPlanningFields from './TaskPlanningFields.vue'
import { formFromRule, retargetForm, type RecurrenceForm } from './recurrenceForm'
import { useRecurrenceSetup } from './useRecurrenceSetup'
import { useTaskForm } from './useTaskForm'

/** « Nouvelle tâche » (specs §3.3): the name first, Enter (Ctrl+Entrée anywhere) creates. */
const { open, defaults } = defineProps<{ open: boolean; defaults: NewTaskDefaults }>()
const emit = defineEmits<{ close: [] }>()

const ctx = useTaskForm()
const actions = useTaskActions()
const setup = useRecurrenceSetup()
const formId = useId()
const today = computed(() => ctx.today.value)
const more = ref(false)
const titleError = ref<string>()
const dateError = ref<string>()
const repeatError = ref<string>()
const planning = useTemplateRef<InstanceType<typeof TaskPlanningFields>>('planning')

const blank = () => ({
  title: '',
  status: (defaults.status ?? 'todo') as TaskStatus,
  plannedDate: (defaults.plannedDate ?? null) as ISODate | null,
  slot: (defaults.slot ?? 'none') as Slot,
  categoryId: defaults.categoryId ?? null,
  priority: (defaults.priority ?? 'moderate') as Priority,
  dueDate: null as ISODate | null,
  description: '',
})
const task = reactive(blank())
const repeat = ref<RecurrenceForm>(formFromRule(undefined, task, today.value))

watch(
  () => open,
  (isOpen) => {
    if (!isOpen) return
    Object.assign(task, blank())
    repeat.value = formFromRule(undefined, task, today.value)
    more.value = false
    titleError.value = dateError.value = repeatError.value = undefined
  },
)

watch(
  () => task.plannedDate,
  (date, before) => {
    repeat.value = retargetForm(repeat.value, before ?? today.value, date ?? today.value)
  },
  { flush: 'sync' },
)

watch(
  () => [task.plannedDate, task.status],
  () => (dateError.value = undefined),
)

function save(): void {
  titleError.value = dateError.value = repeatError.value = undefined
  const result = actions.createTask({ ...task, comment: null })
  if ('error' in result) {
    if (result.error === 'follow_requires_date') {
      dateError.value = 'Choisissez une date de vérification.'
      void planning.value?.askPlannedDate()
    } else titleError.value = errorMessage(result.error)
    return
  }
  if (repeat.value.frequency !== 'none') {
    const error = setup.start(result.task.id, repeat.value)
    if (error) repeatError.value = error
  }
  emit('close')
}
</script>

<template>
  <DialogSheet :open="open" title="Nouvelle tâche" @update:open="$event || emit('close')">
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Ctrl+Entrée -->
    <form
      :id="formId"
      class="quick-create"
      novalidate
      @submit.prevent="save"
      @keydown.ctrl.enter.prevent="save"
    >
      <TextField
        v-model="task.title"
        label="Nom de la tâche"
        required
        :error="titleError"
        autocomplete="off"
      />
      <TaskPlanningFields
        ref="planning"
        v-model:status="task.status"
        v-model:planned-date="task.plannedDate"
        v-model:slot="task.slot"
        v-model:category-id="task.categoryId"
        v-model:priority="task.priority"
        :due-date="task.dueDate"
        :date-error="dateError"
        shortcuts
      />
      <DisclosureSection v-model:open="more" title="Informations complémentaires">
        <div class="quick-create__more">
          <DateField
            v-model="task.dueDate"
            label="Date limite"
            :today="today"
            :day-info="ctx.dayInfo"
          />
          <TextArea v-model="task.description" label="Description" />
          <RecurrenceFields v-model="repeat" :error="repeatError" />
        </div>
      </DisclosureSection>
    </form>
    <template #footer>
      <AppButton type="submit" :form="formId" aria-keyshortcuts="Control+Enter">
        Créer la tâche
      </AppButton>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
.quick-create,
.quick-create__more {
  display: grid;
  gap: var(--space-4);
}

.quick-create__more {
  padding-top: var(--space-2);
}
</style>
