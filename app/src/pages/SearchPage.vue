<script setup lang="ts">
import { SearchX } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { plural, type Task } from '@oriane/domain'
import { groupResults } from '@/components/search/groups'
import SearchResultItem from '@/components/search/SearchResultItem.vue'
import { shellStatus } from '@/components/shell/useShellPrefs'
import AppButton from '@/components/ui/AppButton.vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import { useTaskCardActions } from '@/composables/useTaskCardActions'
import { searchTasks } from '@/data/queries'
import { useDataStore } from '@/stores/data'
import { useFiltersStore } from '@/stores/filters'

const LIMIT = 200
const route = useRoute()
const data = useDataStore()
const filters = useFiltersStore()
const { onOpen } = useTaskCardActions()

const query = computed(() => String(route.query.q ?? '').trim())
const items = ref<Task[]>([])
const total = ref(0)
const loading = ref(false)
const failed = ref(false)
const groups = computed(() => groupResults(items.value))
let latest = 0

async function run() {
  const mine = ++latest
  if (query.value === '' && !filters.active) {
    items.value = []
    total.value = 0
    return
  }
  loading.value = true
  failed.value = false
  try {
    const page = await searchTasks(
      { ...filters.filters, text: query.value },
      { today: data.ctx().today, deleted: 'all', limit: LIMIT },
    )
    if (mine !== latest) return
    items.value = page.items
    total.value = page.total
  } catch {
    if (mine === latest) failed.value = true
  } finally {
    if (mine === latest) loading.value = false
  }
}

// The top bar's field drives the address (`createLiveSearch`); the address fills the field back.
watch(
  query,
  (q) => {
    if (shellStatus.search.trim() !== q) shellStatus.search = q
    void run()
  },
  { immediate: true },
)
watch(() => filters.filters, run, { deep: true })

// Announced once the results are in, never while typing.
const summary = computed(() => {
  if (loading.value || failed.value || (query.value === '' && !filters.active)) return ''
  const count = total.value === 0 ? 'Aucun résultat' : plural(total.value, 'résultat')
  const what = query.value ? ` pour « ${query.value} »` : ''
  return `${count}${what}${filters.active ? ', avec des filtres actifs' : ''}`
})

// Up and down arrows move between results; up from the first goes back to the field.
function onListKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const all = [...document.querySelectorAll<HTMLElement>('#contenu [data-search-result]')]
  const index = all.indexOf(event.target as HTMLElement)
  if (index < 0) return
  event.preventDefault()
  const next = all[index + (event.key === 'ArrowDown' ? 1 : -1)]
  if (next) next.focus()
  else if (event.key === 'ArrowUp')
    document.querySelector<HTMLElement>('#app [role="search"] input')?.focus()
}

const category = (task: Task) => data.categories.find((c) => c.id === task.categoryId) ?? null
</script>

<template>
  <div class="search-page">
    <p class="search-page__summary" role="status">{{ summary }}</p>
    <EmptyState v-if="failed" :icon="SearchX" title="La recherche n'a pas abouti">
      Un problème est survenu. Réessayez.
      <template #action><AppButton variant="secondary" @click="run">Réessayer</AppButton></template>
    </EmptyState>
    <SkeletonBlock v-else-if="loading && items.length === 0" />
    <EmptyState
      v-else-if="query === '' && !filters.active"
      :icon="SearchX"
      title="Cherchez une tâche"
    >
      Saisissez un mot du titre, de la description, d'un commentaire ou de l'historique, y compris
      pour une tâche terminée ou lointaine.
    </EmptyState>
    <EmptyState
      v-else-if="items.length === 0"
      :icon="SearchX"
      title="Aucune tâche ne correspond à ces critères."
    >
      <template v-if="query">Vous avez cherché « {{ query }} ». </template>
      <template v-if="filters.active"
        >Des filtres sont actifs et réduisent les résultats.
      </template>
      Vérifiez l'orthographe ou essayez un mot plus court.
      <template v-if="filters.active" #action>
        <AppButton variant="secondary" @click="filters.reset()">Effacer les filtres</AppButton>
      </template>
    </EmptyState>
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Arrow keys between results -->
    <div v-else class="search-page__results" @keydown="onListKeydown">
      <section v-for="group in groups" :key="group.key" class="search-page__group">
        <h2 class="search-page__heading">
          {{ group.title }}
          <CounterBadge :count="group.tasks.length" :label="plural(group.tasks.length, 'tâche')" />
        </h2>
        <ul class="search-page__list">
          <SearchResultItem
            v-for="task in group.tasks"
            :key="task.id"
            :task="task"
            :query="query"
            :category="category(task)"
            :today="data.ctx().today"
            @open="onOpen(task.id)"
          />
        </ul>
      </section>
      <p v-if="total > items.length" class="search-page__summary">
        Les {{ items.length }} premiers résultats sont affichés : précisez votre recherche.
      </p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.search-page {
  display: grid;
  gap: var(--space-4);
  max-width: var(--page-max-width);
}

.search-page__summary {
  color: var(--color-text-muted);

  // Out of the flow when empty, but still rendered so that it announces.
  &:empty {
    position: absolute;
  }
}

.search-page__results {
  display: grid;
  gap: var(--space-4);
}

.search-page__group {
  display: grid;
  gap: var(--space-2);
}

.search-page__heading {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-lg);
}

.search-page__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 26rem), 1fr));
  gap: var(--space-2) var(--space-4);
  margin: 0;
  padding: 0;
}
</style>
