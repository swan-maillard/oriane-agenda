<script setup lang="ts">
import { Menu, Plus, TriangleAlert } from 'lucide-vue-next'
import { onBeforeUnmount, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import FilterButton from '@/components/ui/FilterButton.vue'
import IconButton from '@/components/ui/IconButton.vue'
import SearchField from '@/components/ui/SearchField.vue'
import { createLiveSearch, SEARCH_DEBOUNCE, SEARCH_PATH } from '@/router/liveSearch'
import { useDataStore } from '@/stores/data'
import { UNFILTERED_PATHS } from './navigation'
import UpdateReadyPill from './UpdateReadyPill.vue'
import { shellStatus, useNewTask } from './useShellPrefs'

const { title, drawer } = defineProps<{ title: string; drawer: boolean }>()
defineEmits<{ menu: [] }>()

const heading = useTemplateRef<HTMLHeadingElement>('heading')
const newTask = useNewTask()
const route = useRoute()
const data = useDataStore()
const live = createLiveSearch(useRouter())
let timer: ReturnType<typeof setTimeout> | undefined

function runSearch() {
  clearTimeout(timer)
  void live.run(shellStatus.search)
}

// Live results: each pause in typing updates them; clearing the field leaves at once.
watch(
  () => shellStatus.search,
  (text) => {
    clearTimeout(timer)
    if (text.trim() === '') runSearch()
    else timer = setTimeout(runSearch, SEARCH_DEBOUNCE)
  },
)

// Leaving the results empties the field.
watch(
  () => route.path,
  (path, previous) => {
    if (previous === SEARCH_PATH && path !== SEARCH_PATH) shellStatus.search = ''
  },
)

function onSearchKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    event.preventDefault()
    runSearch()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    if (shellStatus.search !== '') shellStatus.search = ''
    else void live.leave()
  } else if (event.key === 'ArrowDown' && route.path === SEARCH_PATH) {
    const first = document.querySelector<HTMLElement>('#contenu [data-search-result]')
    if (!first) return
    event.preventDefault()
    first.focus()
  }
}

onBeforeUnmount(() => clearTimeout(timer))

defineExpose({ focusTitle: () => heading.value?.focus() })
</script>

<template>
  <header class="top-bar">
    <div class="top-bar__lead">
      <IconButton
        v-if="drawer"
        :icon="Menu"
        label="Ouvrir le menu"
        tooltip="none"
        @click="$emit('menu')"
      />
      <h1 ref="heading" class="top-bar__title" tabindex="-1">{{ title }}</h1>
      <div id="topbar-controls" class="top-bar__controls" />
    </div>
    <div class="top-bar__tools">
      <UpdateReadyPill />
      <p v-if="shellStatus.saveFailed" class="top-bar__status" role="status">
        <TriangleAlert :size="16" aria-hidden="true" />
        Enregistrement impossible
      </p>
      <p v-else-if="data.backupStatus.lastError" class="top-bar__status" role="status">
        <TriangleAlert :size="16" aria-hidden="true" />
        <RouterLink to="/parametres?section=donnees">Copie du jour impossible</RouterLink>
      </p>
      <SearchField
        v-model="shellStatus.search"
        class="top-bar__search"
        @keydown="onSearchKeydown"
      />
      <FilterButton
        v-if="!UNFILTERED_PATHS.includes(route.path)"
        :active="shellStatus.filtersActive"
        :expanded="shellStatus.filtersOpen"
        @click="shellStatus.filtersOpen = !shellStatus.filtersOpen"
      />
      <AppButton class="top-bar__new" :icon="Plus" aria-keyshortcuts="n" @click="newTask.request()">
        Nouvelle tâche
      </AppButton>
    </div>
  </header>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.top-bar {
  position: sticky;
  inset-block-start: 0;
  z-index: var(--z-sticky);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3) var(--space-4);
  min-height: var(--topbar-height);
  padding: var(--space-3) var(--space-8);
  background: var(--color-background);
}

.top-bar__lead {
  display: flex;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  min-width: 0;
}

.top-bar__title {
  font-size: var(--font-size-xl);
  white-space: nowrap;
}

.top-bar__controls {
  display: flex;
  align-items: center;
  gap: var(--space-2);

  &:empty {
    display: none;
  }
}

.top-bar__tools {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-inline-start: auto;
}

.top-bar__search {
  width: 15rem;
}

.top-bar__status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--color-danger-soft);
  font-size: var(--font-size-sm);
  white-space: nowrap;

  svg {
    color: var(--color-danger-ink);
  }
}

@media (max-width: bp.$sidebar-drawer) {
  .top-bar {
    padding: var(--space-2) var(--space-4);
  }

  .top-bar__tools {
    flex: 1 1 100%;
    flex-wrap: wrap;
  }

  .top-bar__search {
    flex: 1;
    width: auto;
  }
}

@media (max-width: bp.$sheet) {
  .top-bar__lead {
    flex: 1;
  }

  .top-bar__new {
    position: fixed;
    inset-block-end: calc(var(--space-4) + env(safe-area-inset-bottom));
    inset-inline-end: var(--space-4);
    box-shadow: var(--shadow-raised);
  }
}
</style>
