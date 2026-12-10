<script setup lang="ts">
import { formatLongDate, sortAbsences, type Absence } from '@oriane/domain'
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { useToasts } from '@/components/ui/useToasts'
import { useAbsenceActions } from '@/composables/useEntityActions'
import { useDataStore } from '@/stores/data'
import AbsenceDialog from './AbsenceDialog.vue'

const data = useDataStore()
const actions = useAbsenceActions()
const toasts = useToasts()
const today = computed(() => data.ctx().today)
const list = computed(() => sortAbsences(data.absences))
const editing = ref<Absence | null>(null)
const dialogOpen = ref(false)

function edit(absence: Absence | null) {
  editing.value = absence
  dialogOpen.value = true
}
function remove(absence: Absence) {
  actions.delete(absence.id)
  toasts.push({ message: 'Période supprimée.', onAction: () => actions.upsert(absence) })
}
const title = (a: Absence) =>
  `${a.kind === 'leave' ? 'Congé' : 'Absence'}${a.label ? ` : ${a.label}` : ''}`
const dates = (a: Absence) =>
  a.startDate === a.endDate
    ? formatLongDate(a.startDate, today.value)
    : `du ${formatLongDate(a.startDate, today.value)} au ${formatLongDate(a.endDate, today.value)}`
</script>

<template>
  <div class="absences">
    <p v-if="list.length === 0" class="absences__empty">
      Aucun congé ni aucune absence enregistrés.
    </p>
    <ul v-else class="absences__list">
      <li v-for="a in list" :key="a.id" class="absences__row">
        <span class="absences__text">
          <strong>{{ title(a) }}</strong>
          <span>{{ dates(a) }}</span>
        </span>
        <IconButton :icon="Pencil" :label="`Modifier : ${title(a)}`" @click="edit(a)" />
        <IconButton :icon="Trash2" :label="`Supprimer : ${title(a)}`" @click="remove(a)" />
      </li>
    </ul>
    <AppButton variant="secondary" size="sm" :icon="Plus" @click="edit(null)"
      >Ajouter un congé ou une absence</AppButton
    >
    <AbsenceDialog v-model:open="dialogOpen" :absence="editing" />
  </div>
</template>

<style scoped lang="scss">
.absences {
  display: grid;
  gap: var(--space-3);
  justify-items: start;
}

.absences__empty {
  margin: 0;
  color: var(--color-text-muted);
}

.absences__list {
  display: grid;
  gap: var(--space-1);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.absences__row {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.absences__text {
  display: grid;
  flex: 1;
  min-width: 0;
  overflow-wrap: break-word;

  span {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
}
</style>
