<script setup lang="ts">
import { followUps } from '@oriane/domain'
import { Eye, SearchX } from 'lucide-vue-next'
import { computed } from 'vue'
import { followNotes } from '@/components/lists/followNote'
import ListPageState from '@/components/lists/ListPageState.vue'
import TaskGroupSection from '@/components/lists/TaskGroupSection.vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { useTaskSheet } from '@/composables/useTaskSheet'
import { useDataStore } from '@/stores/data'
import { useFiltersStore } from '@/stores/filters'

const data = useDataStore()
const filters = useFiltersStore()
const sheet = useTaskSheet()

const groups = computed(() => {
  const g = followUps(filters.apply(data.tasks), data.ctx().today)
  return [
    { id: 'late', title: 'En retard', tasks: g.late, empty: 'Aucun suivi en retard.' },
    {
      id: 'week',
      title: 'Cette semaine',
      tasks: g.thisWeek,
      empty: 'Rien à vérifier cette semaine.',
    },
    { id: 'upcoming', title: 'À venir', tasks: g.upcoming, empty: 'Aucun suivi plus tard.' },
  ]
})
const notes = computed(() =>
  followNotes(
    groups.value.flatMap((g) => g.tasks),
    data.events,
  ),
)
// The three groups stay in place, so an empty one says so rather than vanishing.
const total = computed(() => groups.value.reduce((n, g) => n + g.tasks.length, 0))
</script>

<template>
  <ListPageState :status="data.status" @retry="data.load()">
    <EmptyState
      v-if="total === 0 && filters.active"
      :icon="SearchX"
      title="Aucun suivi ne correspond"
    >
      Aucun suivi ne répond à la recherche ou aux filtres.
      <template #action>
        <AppButton variant="secondary" @click="filters.reset()">Effacer les filtres</AppButton>
      </template>
    </EmptyState>
    <EmptyState v-else-if="total === 0" :icon="Eye" title="Aucun suivi en cours">
      Les dossiers dont vous attendez une réponse apparaîtront ici, classés par date de relance.
      <template #action>
        <AppButton @click="sheet.openCreate({ status: 'follow' })">Nouveau suivi</AppButton>
      </template>
    </EmptyState>
    <div v-else class="follow-ups">
      <TaskGroupSection
        v-for="group in groups"
        :key="group.id"
        :title="group.title"
        :tasks="group.tasks"
        :empty="group.empty"
        :notes="notes"
        show-date
        hide-follow-chip
        columns
      />
    </div>
  </ListPageState>
</template>

<style scoped lang="scss">
// The groups stack in order of urgency; in each, the cards go side by side when there is room.
.follow-ups {
  display: grid;
  gap: var(--space-6);
  max-width: var(--page-max-width);
}
</style>
