<script setup lang="ts">
import { priorityGroups, type PriorityGroup } from '@oriane/domain'
import { Flag, SearchX } from 'lucide-vue-next'
import { computed } from 'vue'
import ListPageState from '@/components/lists/ListPageState.vue'
import PriorityGroupList from '@/components/lists/PriorityGroupList.vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { useTaskActions } from '@/composables/useTaskActions'
import { useTaskSheet } from '@/composables/useTaskSheet'
import { useDataStore } from '@/stores/data'
import { useFiltersStore } from '@/stores/filters'

const data = useDataStore()
const filters = useFiltersStore()
const actions = useTaskActions()
const sheet = useTaskSheet()

const groups = computed(() =>
  priorityGroups(filters.apply(data.tasks), data.ctx().today, data.calendar),
)
const total = computed(() => groups.value.reduce((sum, g) => sum + g.count, 0))

function reorder(group: PriorityGroup, id: string, toIndex: number) {
  actions.reorderInPriority(group.tasks, id, toIndex)
}
</script>

<template>
  <ListPageState :status="data.status" @retry="data.load()">
    <EmptyState
      v-if="total === 0 && filters.active"
      :icon="SearchX"
      title="Aucune tâche ne correspond"
    >
      Aucune tâche active ne répond à la recherche ou aux filtres.
      <template #action>
        <AppButton variant="secondary" @click="filters.reset()">Effacer les filtres</AppButton>
      </template>
    </EmptyState>
    <EmptyState v-else-if="total === 0" :icon="Flag" title="Aucune tâche à classer">
      Vos tâches en cours apparaîtront ici, de la plus urgente à la plus légère.
      <template #action>
        <AppButton @click="sheet.openCreate()">Nouvelle tâche</AppButton>
      </template>
    </EmptyState>
    <div v-else class="priorities">
      <div class="priorities__columns">
        <PriorityGroupList
          v-for="group in groups"
          :key="group.priority"
          :group="group"
          :today="data.ctx().today"
          :reorderable="!filters.active"
          @reorder="(id, to) => reorder(group, id, to)"
          @reset="actions.resetPriorityOrder(group.tasks)"
        />
      </div>
    </div>
  </ListPageState>
</template>

<style scoped lang="scss">
.priorities {
  container-type: inline-size;
  max-width: var(--page-max-width);
}

.priorities__columns {
  display: grid;
  gap: var(--space-6);
}

// Three columns only when each keeps the card quick actions (cards ≥ 20rem): Urgentes | Modérées | Faibles side by side.
@container (min-width: 66rem) {
  .priorities__columns {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: start;
    gap: var(--space-4);
  }
}
</style>
