<script setup lang="ts">
import { byCategory, plural } from '@oriane/domain'
import { Plus, Tags } from 'lucide-vue-next'
import { computed, ref, useId } from 'vue'
import CategoryManager from '@/components/categories/CategoryManager.vue'
import CategoryTiles from '@/components/categories/CategoryTiles.vue'
import {
  groupKey,
  pickGroup,
  SORT_OPTIONS,
  sortTasks,
  type CategorySort,
} from '@/components/categories/categoryStats'
import ListPageState from '@/components/lists/ListPageState.vue'
import ListTaskCard from '@/components/lists/ListTaskCard.vue'
import AppButton from '@/components/ui/AppButton.vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useTaskSheet } from '@/composables/useTaskSheet'
import { useDataStore } from '@/stores/data'
import { useFiltersStore } from '@/stores/filters'

const data = useDataStore()
const filters = useFiltersStore()
const sheet = useTaskSheet()
const sort = ref<CategorySort>('date')
const managing = ref(false)
const chosen = ref<string | null>(null)
const headingId = useId()

const groups = computed(() =>
  byCategory(filters.apply(data.tasks), data.categories).filter(
    (g) => g.category !== null || g.count > 0,
  ),
)
const current = computed(() => pickGroup(groups.value, chosen.value))
const selected = computed({
  get: () => (current.value ? groupKey(current.value) : ''),
  set: (key: string) => (chosen.value = key),
})
const tasks = computed(() => (current.value ? sortTasks(current.value.tasks, sort.value) : []))
</script>

<template>
  <ListPageState :status="data.status" @retry="data.load()">
    <div class="categories">
      <EmptyState v-if="groups.length === 0" :icon="Tags" title="Aucune catégorie">
        Rangez vos tâches par thème : stages, examens, dossiers étudiants…
        <template #action>
          <AppButton variant="secondary" @click="managing = true">Créer une catégorie</AppButton>
        </template>
      </EmptyState>
      <template v-else>
        <CategoryTiles v-model="selected" :groups="groups" />
        <section v-if="current" class="categories__tasks" :aria-labelledby="headingId">
          <div class="categories__header">
            <h2 :id="headingId" class="categories__title">
              {{ current.category?.name ?? 'Sans catégorie' }}
              <CounterBadge :count="current.count" :label="plural(current.count, 'tâche')" />
            </h2>
            <SegmentedControl
              v-if="current.count > 1"
              v-model="sort"
              label="Trier par"
              :options="SORT_OPTIONS"
            />
          </div>
          <ul v-if="current.count > 0" class="categories__list">
            <li v-for="task in tasks" :key="task.id">
              <ListTaskCard :task="task" :show-category="false" />
            </li>
          </ul>
          <div v-else class="categories__empty">
            <p>Aucune tâche active.</p>
            <AppButton
              variant="ghost"
              size="sm"
              :icon="Plus"
              @click="sheet.openCreate({ categoryId: current.category?.id ?? null })"
            >
              Ajouter une tâche
            </AppButton>
          </div>
        </section>
      </template>
      <DisclosureSection v-model:open="managing" title="Gérer les catégories" :level="2">
        <CategoryManager />
      </DisclosureSection>
    </div>
  </ListPageState>
</template>

<style scoped lang="scss">
.categories {
  display: grid;
  gap: var(--space-6);
  max-width: var(--page-max-width);
}

.categories__tasks {
  display: grid;
  gap: var(--space-3);
}

.categories__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
}

.categories__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.categories__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(22rem, 1fr));
  align-items: start;
  gap: var(--density-stack-gap) var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.categories__empty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-muted);
}
</style>
