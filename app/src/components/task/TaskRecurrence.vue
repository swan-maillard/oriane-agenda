<script setup lang="ts">
import type { ISODate, Task } from '@oriane/domain'
import { computed, ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import { useRecurrenceActions } from '@/composables/useEntityActions'
import RecurrenceFields from './RecurrenceFields.vue'
import { formError, formFromRule, ruleChanges } from './recurrenceForm'
import { dateWords } from './taskText'
import { useRecurrenceSetup } from './useRecurrenceSetup'
import { useTaskForm } from './useTaskForm'

/** §6.7 / §8.3 the repetition of a task: set it up, change the next ones, pause, resume. */
const { task } = defineProps<{ task: Task }>()
const ctx = useTaskForm()
const recurrences = useRecurrenceActions()
const setup = useRecurrenceSetup()
const open = ref(false)
const error = ref<string>()
const note = ref<string>()
const pausing = ref(false)
const pauseFrom = ref<ISODate | null>(null)
const pauseUntil = ref<ISODate | null>(null)

const rule = computed(() => ctx.data.recurrences.find((r) => r.id === task.recurrenceId))
const form = ref(formFromRule(rule.value, task, ctx.today.value))
watch(rule, (r) => (form.value = formFromRule(r, task, ctx.today.value)))
const paused = computed(() => {
  const r = rule.value
  if (!r?.pausedFrom) return null
  const from = dateWords(r.pausedFrom, ctx.today.value).slice(3)
  const until = r.pausedUntil
    ? ` jusqu'au ${dateWords(r.pausedUntil, ctx.today.value).slice(3)}`
    : ''
  return `Répétition suspendue à partir du ${from}${until}.`
})

function done(message: string): void {
  error.value = undefined
  note.value = message
}

function save(): void {
  note.value = undefined
  error.value = formError(form.value) ?? undefined
  if (error.value) return
  if (!rule.value) {
    const failure = setup.start(task.id, form.value)
    return failure ? void (error.value = failure) : done('Répétition programmée.')
  }
  if (form.value.frequency === 'none') return stop()
  const changes = ruleChanges(rule.value, form.value)
  if (Object.keys(changes).length === 0) return done('Aucun changement à enregistrer.')
  recurrences.editFuture(rule.value.id, task.occurrenceDate ?? ctx.today.value, changes)
  done('Les occurrences suivantes suivent la nouvelle règle.')
}

function stop(): void {
  if (!rule.value) return
  recurrences.upsert({ ...rule.value, endDate: task.occurrenceDate ?? ctx.today.value })
  done('Cette occurrence est la dernière.')
}

function pause(): void {
  if (!rule.value) return
  recurrences.pause(rule.value.id, pauseFrom.value ?? ctx.today.value, pauseUntil.value)
  pausing.value = false
  done('Répétition suspendue.')
}
</script>

<template>
  <DisclosureSection v-model:open="open" title="Répétition">
    <div class="task-recurrence">
      <RecurrenceFields v-model="form" :error="error" :lock-start="!!rule" />
      <div class="task-recurrence__actions">
        <AppButton v-if="rule" variant="ghost" size="sm" @click="stop">
          Arrêter après celle-ci
        </AppButton>
        <AppButton
          v-if="rule || form.frequency !== 'none'"
          variant="secondary"
          size="sm"
          @click="save"
        >
          {{ rule ? 'Appliquer aux suivantes' : 'Programmer la répétition' }}
        </AppButton>
      </div>
      <template v-if="rule">
        <p v-if="paused" class="task-recurrence__note">{{ paused }}</p>
        <div class="task-recurrence__actions">
          <AppButton
            v-if="paused"
            variant="secondary"
            size="sm"
            @click="rule && recurrences.resume(rule.id)"
          >
            Reprendre la répétition
          </AppButton>
          <AppButton
            v-else
            variant="ghost"
            size="sm"
            :aria-expanded="pausing"
            @click="pausing = !pausing"
          >
            Suspendre…
          </AppButton>
        </div>
        <div v-if="pausing && !paused" class="task-recurrence__pause">
          <DateField
            v-model="pauseFrom"
            label="Suspendre à partir du"
            placeholder="Aujourd'hui"
            :today="ctx.today.value"
          />
          <DateField
            v-model="pauseUntil"
            label="Jusqu'au (facultatif)"
            placeholder="Jusqu'à la reprise"
            :today="ctx.today.value"
          />
          <AppButton size="sm" @click="pause">Suspendre la répétition</AppButton>
        </div>
      </template>
      <p v-if="note" class="task-recurrence__note" role="status">{{ note }}</p>
    </div>
  </DisclosureSection>
</template>

<style scoped lang="scss">
.task-recurrence,
.task-recurrence__pause {
  display: grid;
  gap: var(--space-3);
  padding-top: var(--space-2);
}

.task-recurrence__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-2);
}

.task-recurrence__note {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
