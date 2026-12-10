<script setup lang="ts">
import type { Uuid } from '@oriane/domain'
import { formatLongDate } from '@oriane/domain'
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useTaskActions } from '@/composables/useTaskActions'
import { useDataStore } from '@/stores/data'
import { trashRows } from './settingsModel'

const data = useDataStore()
const tasks = useTaskActions()
const today = computed(() => data.ctx().today)
const rows = computed(() => trashRows(data.tasks))
const askEmpty = ref(false)
const askPurge = ref<Uuid | null>(null)

const purgeTitle = computed(() => data.tasksById.get(askPurge.value ?? '')?.title ?? '')
</script>

<template>
  <div class="trash">
    <p class="trash__intro">
      Les tâches supprimées restent 30 jours dans la corbeille, puis elles sont effacées pour de
      bon.
    </p>
    <p v-if="rows.length === 0" class="trash__empty">La corbeille est vide.</p>
    <ul v-else class="trash__list">
      <li v-for="r in rows" :key="r.task.id" class="trash__row">
        <span class="trash__text">
          <strong>{{ r.task.title }}</strong>
          <span>Effacée définitivement le {{ formatLongDate(r.purgeOn, today) }}</span>
        </span>
        <AppButton variant="secondary" size="sm" @click="tasks.restoreTask(r.task.id)"
          >Restaurer<span class="visually-hidden"> : {{ r.task.title }}</span></AppButton
        >
        <AppButton variant="ghost" size="sm" @click="askPurge = r.task.id"
          >Supprimer<span class="visually-hidden">
            définitivement : {{ r.task.title }}</span
          ></AppButton
        >
      </li>
    </ul>
    <AppButton v-if="rows.length" variant="danger" size="sm" @click="askEmpty = true"
      >Vider la corbeille</AppButton
    >
    <ConfirmDialog
      :open="askEmpty"
      title="Vider la corbeille ?"
      confirm-label="Vider la corbeille"
      @update:open="askEmpty = $event"
      @confirm="tasks.purgeAll(rows.map((r) => r.task.id))"
    >
      <p>
        Les {{ rows.length }} tâches de la corbeille seront effacées définitivement. Cette action ne
        peut pas être annulée.
      </p>
    </ConfirmDialog>
    <ConfirmDialog
      :open="askPurge !== null"
      title="Supprimer définitivement ?"
      confirm-label="Supprimer définitivement"
      @update:open="askPurge = $event ? askPurge : null"
      @confirm="askPurge && tasks.purge(askPurge)"
    >
      <p>
        « {{ purgeTitle }} » sera effacée définitivement. Cette action ne peut pas être annulée.
      </p>
    </ConfirmDialog>
  </div>
</template>

<style scoped lang="scss">
.trash {
  display: grid;
  gap: var(--space-3);
  justify-items: start;
}

.trash__intro,
.trash__empty {
  margin: 0;
  color: var(--color-text-muted);
}

.trash__list {
  display: grid;
  gap: var(--space-2);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.trash__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.trash__text {
  display: grid;
  flex: 1 1 14rem;
  min-width: 0;
  overflow-wrap: break-word;

  span {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
}
</style>
