<script setup lang="ts">
import { doneList } from '@oriane/domain'
import { CircleCheckBig, SearchX } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import {
  groupByDay,
  PERIOD_OPTIONS,
  periodRange,
  type Period,
} from '@/components/lists/completedPeriods'
import ListPageState from '@/components/lists/ListPageState.vue'
import TaskGroupSection from '@/components/lists/TaskGroupSection.vue'
import AppButton from '@/components/ui/AppButton.vue'
import DateField from '@/components/ui/DateField.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useDataStore } from '@/stores/data'
import { useFiltersStore } from '@/stores/filters'

const DAYS_PER_PAGE = 20

const data = useDataStore()
const filters = useFiltersStore()
const period = ref<Period>('all')
const from = ref<string | null>(null)
const to = ref<string | null>(null)
const shownDays = ref(DAYS_PER_PAGE)

const today = computed(() => data.ctx().today)
const days = computed(() => {
  const range = periodRange(period.value, today.value, { from: from.value, to: to.value })
  return groupByDay(doneList(filters.apply(data.tasks), range), today.value)
})
const hasAnyDone = computed(() => data.tasks.some((t) => t.status === 'done' && !t.deletedAt))
const constrained = computed(() => period.value !== 'all' || filters.active)

watch([period, from, to], () => (shownDays.value = DAYS_PER_PAGE))

function showAll() {
  period.value = 'all'
  filters.reset()
}
</script>

<template>
  <ListPageState :status="data.status" @retry="data.load()">
    <EmptyState v-if="!hasAnyDone" :icon="CircleCheckBig" title="Aucune tâche terminée">
      Les tâches que vous terminez arrivent ici, à rouvrir si besoin.
    </EmptyState>
    <div v-else class="completed">
      <div class="completed__toolbar">
        <SegmentedControl v-model="period" label="Période" :options="PERIOD_OPTIONS" />
        <div v-if="period === 'custom'" class="completed__range">
          <DateField v-model="from" label="Du" :today="today" placeholder="Premier jour" />
          <DateField v-model="to" label="Au" :today="today" placeholder="Dernier jour" />
        </div>
      </div>
      <EmptyState v-if="days.length === 0" :icon="SearchX" title="Aucune tâche terminée ici">
        Aucune tâche terminée ne correspond à cette période ou à ces filtres.
        <template v-if="constrained" #action>
          <AppButton variant="secondary" @click="showAll">Tout afficher</AppButton>
        </template>
      </EmptyState>
      <template v-else>
        <div class="completed__days">
          <TaskGroupSection
            v-for="day in days.slice(0, shownDays)"
            :key="day.date"
            :title="day.title"
            :tasks="day.tasks"
            :show-date="false"
            completed
          />
        </div>
        <AppButton
          v-if="days.length > shownDays"
          variant="secondary"
          @click="shownDays += DAYS_PER_PAGE"
        >
          Afficher les jours précédents
        </AppButton>
      </template>
    </div>
  </ListPageState>
</template>

<style scoped lang="scss">
.completed {
  display: grid;
  gap: var(--space-6);
  max-width: var(--page-max-width);
}

// Days flow in two balanced columns when there is room, newest at the top left.
.completed__days {
  columns: 2 24rem;
  column-gap: var(--space-8);

  > * {
    break-inside: avoid;
    margin-block-end: var(--space-6);
  }
}

.completed__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-3) var(--space-6);
}

.completed__range {
  flex: 1 1 20rem;
  max-width: 32rem;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: var(--space-3);
}
</style>
