<script setup lang="ts">
import { dateOfInstant, formatLongDate, type TaskEvent, type Uuid } from '@oriane/domain'
import { History } from 'lucide-vue-next'
import { computed, ref, useTemplateRef, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import CheckboxRound from '@/components/ui/CheckboxRound.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import PopoverMenu from '@/components/ui/PopoverMenu.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import TextArea from '@/components/ui/TextArea.vue'
import TextField from '@/components/ui/TextField.vue'
import { taskMoreItems, useTaskCardActions } from '@/composables/useTaskCardActions'
import { useTaskActions } from '@/composables/useTaskActions'
import { taskEvents } from '@/data/queries'
import TaskComments from './TaskComments.vue'
import TaskHistory from './TaskHistory.vue'
import TaskPlanningFields from './TaskPlanningFields.vue'
import TaskRecurrence from './TaskRecurrence.vue'
import TaskSheetActions from './TaskSheetActions.vue'
import TaskSubtasks from './TaskSubtasks.vue'
import { findTask } from './taskLookup'
import { lateSinceText } from './taskText'
import { useTaskDraft } from './useTaskDraft'
import { useTaskForm } from './useTaskForm'

/** §3.4 the detail sheet: main fields first, the rest folded, every change saved on its own. */
const { open, taskId } = defineProps<{ open: boolean; taskId: Uuid | null }>()
const emit = defineEmits<{ close: [] }>()

const ctx = useTaskForm()
const card = useTaskCardActions()
const actions = useTaskActions()
// A previewed occurrence shows as it will be; its first change creates it (same id).
const task = computed(() => (taskId ? findTask(taskId) : undefined))
const events = ref<TaskEvent[] | null>(null)
const eventsFailed = ref(false)
const extra = ref(false)
const { draft, scope, titleError, dateError, autosave, reset } = useTaskDraft(task, (e) =>
  events.value?.push(...e),
)
const today = computed(() => ctx.today.value)
const planning = useTemplateRef<InstanceType<typeof TaskPlanningFields>>('planning')
watch(dateError, (error) => error && void planning.value?.askPlannedDate())
const SCOPES = [
  { value: 'one' as const, label: 'Cette occurrence' },
  { value: 'future' as const, label: 'Toutes les suivantes' },
]
const saveLabel = computed(
  () =>
    ({ idle: '', pending: 'Enregistrement…', saved: 'Enregistré', error: autosave.error.value })[
      autosave.state.value
    ] ?? '',
)
const lateSince = computed(() => lateSinceText(draft, today.value))
const dayWords = (instant: string | null) =>
  instant ? formatLongDate(dateOfInstant(instant), today.value) : ''

async function load(id: Uuid): Promise<void> {
  events.value = null
  eventsFailed.value = false
  try {
    const list = await taskEvents(id)
    if (taskId === id) events.value = list
  } catch {
    if (taskId === id) eventsFailed.value = true
  }
}

watch(
  () => [open, taskId] as const,
  ([isOpen, id]) => {
    if (!isOpen) return autosave.flush()
    if (!id || !findTask(id)) return emit('close')
    reset(id)
    extra.value = false
    void load(id)
  },
  { immediate: true },
)

// Dialog actions (follow, postpone…) write elsewhere: reload once the queue has sent them.
let reloadTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => task.value?.updatedAt,
  (now, before) => {
    if (!open || !taskId || !now || !before) return
    clearTimeout(reloadTimer)
    const id = taskId
    reloadTimer = setTimeout(() => void load(id), 1500)
  },
)

/** §6.5 a real report (counted in the review), kept in the current half-day. */
function postponeToToday(): void {
  if (!task.value) return
  autosave.flush()
  actions.postponeTask(task.value.id, { date: today.value, slot: draft.slot }, 'menu')
}

function onMenu(itemId: string): void {
  if (!task.value) return
  card.onMore(task.value.id, itemId)
  if (itemId === 'delete') emit('close')
}
</script>

<template>
  <DialogSheet
    :open="open && !!task"
    title="Fiche de la tâche"
    size="lg"
    side
    focus-title
    @update:open="$event || emit('close')"
  >
    <template v-if="task">
      <TextField
        v-model="draft.title"
        label="Nom de la tâche"
        :error="titleError"
        autocomplete="off"
      />
      <div class="task-sheet__top">
        <!-- eslint-disable-next-line vuejs-accessibility/label-has-for -- wraps the checkbox's input -->
        <label class="task-sheet__complete">
          <CheckboxRound
            :model-value="task.status === 'done'"
            :label="`Terminer : ${task.title}`"
            @update:model-value="card.onComplete(task.id, $event)"
          />
          <span aria-hidden="true">{{ task.status === 'done' ? 'Terminée' : 'Terminer' }}</span>
        </label>
        <TaskSheetActions :task="task" />
        <div class="task-sheet__end">
          <p
            class="task-sheet__saved"
            :class="{ 'task-sheet__saved--error': autosave.state.value === 'error' }"
            aria-live="polite"
          >
            {{ saveLabel }}
          </p>
          <PopoverMenu label="Autres actions" :items="taskMoreItems(task)" @select="onMenu" />
        </div>
      </div>
      <p v-if="lateSince" class="task-sheet__late">
        <History class="task-sheet__late-icon" :size="16" aria-hidden="true" />
        <span>{{ lateSince }}</span>
        <AppButton variant="ghost" size="sm" @click="postponeToToday">
          Reporter à aujourd'hui
        </AppButton>
      </p>
      <SegmentedControl
        v-if="task.recurrenceId && task.status !== 'done'"
        v-model="scope"
        label="Vos modifications s'appliquent à"
        :options="SCOPES"
      />
      <p v-if="task.status === 'done'" class="task-sheet__done">
        Terminée le {{ dayWords(task.completedAt) }}.
      </p>
      <TaskPlanningFields
        ref="planning"
        v-model:status="draft.status"
        v-model:planned-date="draft.plannedDate"
        v-model:slot="draft.slot"
        v-model:category-id="draft.categoryId"
        v-model:priority="draft.priority"
        :due-date="draft.dueDate"
        :date-error="dateError"
        late-shown
      />
      <DateField
        v-model="draft.dueDate"
        label="Date limite"
        :today="today"
        :day-info="ctx.dayInfo"
      />
      <TextArea v-model="draft.description" label="Description" />
      <div class="task-sheet__sections">
        <TaskSubtasks :task="task" />
        <TaskRecurrence :task="task" />
        <TaskComments
          :task-id="task.id"
          :events="events"
          :today="today"
          @added="events?.push(...$event)"
        />
        <DisclosureSection v-model:open="extra" title="Informations complémentaires">
          <dl class="task-sheet__meta">
            <dt>Créée le</dt>
            <dd>{{ dayWords(task.createdAt) }}</dd>
          </dl>
        </DisclosureSection>
        <TaskHistory :events="events" :today="today" :failed="eventsFailed" />
      </div>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.task-sheet__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

// The save state takes only the room left: it never pushes the buttons onto a second line.
.task-sheet__end {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-2);
  min-width: 0;
}

.task-sheet__saved {
  flex: 1 1 0;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  text-align: end;
  white-space: nowrap;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);

  &--error {
    flex-basis: auto;
    white-space: normal;
    color: var(--color-danger-ink);
  }
}

.task-sheet__complete {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-inline-end: var(--space-2);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
}

// On phones the word gives way so the menu stays on the action row.
@media (max-width: bp.$sheet) {
  .task-sheet__complete span {
    display: none;
  }
}

.task-sheet__late {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);

  .app-button {
    margin-inline-start: auto;
  }
}

.task-sheet__late-icon {
  flex: none;
}

.task-sheet__done {
  margin: 0;
  color: var(--color-text-muted);
}

.task-sheet__sections {
  display: grid;
  gap: var(--space-1);
}

.task-sheet__meta {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-1) var(--space-3);
  margin: 0;
  padding-top: var(--space-2);

  dt {
    color: var(--color-text-muted);
  }

  dd {
    margin: 0;
  }
}
</style>
