<script setup lang="ts">
import { validateAbsence, type Absence, type AbsenceError, type ISODate } from '@oriane/domain'
import { ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import TextField from '@/components/ui/TextField.vue'
import { useAbsenceActions } from '@/composables/useEntityActions'
import { useDataStore } from '@/stores/data'

const { absence } = defineProps<{ absence: Absence | null }>()
const open = defineModel<boolean>('open', { default: false })

const data = useDataStore()
const actions = useAbsenceActions()
const kind = ref<Absence['kind']>('leave')
const label = ref('')
const startDate = ref<ISODate | null>(null)
const endDate = ref<ISODate | null>(null)
const error = ref<AbsenceError | null>(null)

const MESSAGES: Record<AbsenceError, string> = {
  label_too_long: 'Le libellé ne peut pas dépasser 120 caractères.',
  date_required: 'Choisissez la date de début et la date de fin.',
  end_before_start: 'La fin ne peut pas précéder le début.',
}

watch(open, (isOpen) => {
  if (!isOpen) return
  kind.value = absence?.kind ?? 'leave'
  label.value = absence?.label ?? ''
  startDate.value = absence?.startDate ?? null
  endDate.value = absence?.endDate ?? null
  error.value = null
})

function save() {
  error.value = validateAbsence({
    label: label.value,
    startDate: startDate.value,
    endDate: endDate.value,
  })
  if (error.value || !startDate.value || !endDate.value) return
  actions.upsert({
    ...(absence ? { id: absence.id } : {}),
    kind: kind.value,
    label: label.value.trim(),
    startDate: startDate.value,
    endDate: endDate.value,
  })
  open.value = false
}
</script>

<template>
  <DialogSheet
    v-model:open="open"
    :title="absence ? 'Modifier la période' : 'Nouvelle période'"
    size="sm"
  >
    <form class="form" novalidate @submit.prevent="save">
      <SegmentedControl
        v-model="kind"
        label="Type"
        :options="[
          { value: 'leave', label: 'Congé' },
          { value: 'absence', label: 'Absence' },
        ]"
      />
      <TextField v-model="label" label="Libellé (facultatif)" placeholder="Vacances de Noël" />
      <DateField v-model="startDate" label="Du" :today="data.ctx().today" />
      <DateField v-model="endDate" label="Au (inclus)" :today="data.ctx().today" />
      <p v-if="error" class="form__error" role="alert">{{ MESSAGES[error] }}</p>
    </form>
    <template #footer>
      <AppButton variant="secondary" @click="open = false">Annuler</AppButton>
      <AppButton @click="save">Enregistrer</AppButton>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
.form {
  display: grid;
  gap: var(--space-4);
}

.form__error {
  margin: 0;
  color: var(--color-danger-ink);
}
</style>
