<script setup lang="ts">
import { prepareSearch } from '@oriane/domain'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMediaQuery } from './useMediaQuery'
import FiltersPanel from '@/components/filters/FiltersPanel.vue'
import ToastRegion from '@/components/ui/ToastRegion.vue'
import AppSidebar from './AppSidebar.vue'
import TopBar from './TopBar.vue'
import { useNewTask } from './useShellPrefs'
import { useDataStore } from '@/stores/data'

const route = useRoute()
const router = useRouter()
const drawer = useMediaQuery('(max-width: 900px)')
const drawerOpen = ref(false)
const topBar = useTemplateRef<InstanceType<typeof TopBar>>('topBar')
const title = computed(() => String(route.meta.title ?? ''))
const newTask = useNewTask()

// After the first navigation only: the initial load keeps the focus at the top of the page.
void router.isReady().then(() =>
  watch(
    () => route.path,
    async () => {
      drawerOpen.value = false
      await nextTick()
      // Typing a search changes the page: the focus stays in the field.
      if (document.activeElement?.closest('[role="search"]')) return
      topBar.value?.focusTitle()
    },
  ),
)

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')
}

function onShortcut(event: KeyboardEvent) {
  if (event.key !== 'n' || event.ctrlKey || event.metaKey || event.altKey) return
  if (isTyping(event.target) || document.querySelector('[aria-modal="true"]')) return
  event.preventDefault()
  newTask.request()
}

// The first search would otherwise normalise every task and comment while she waits; cached
// by identity, it costs nothing once done.
const data = useDataStore()
const prepare = () => prepareSearch(data.tasks, data.events)
function onFocusIn(event: FocusEvent) {
  if ((event.target as HTMLElement | null)?.closest?.('[role="search"]')) prepare()
}
let idle = 0
onMounted(() => {
  document.addEventListener('keydown', onShortcut)
  document.addEventListener('focusin', onFocusIn)
  idle = window.setTimeout(() => window.requestIdleCallback?.(prepare), 2000)
})
onBeforeUnmount(() => {
  window.clearTimeout(idle)
  document.removeEventListener('focusin', onFocusIn)
  document.removeEventListener('keydown', onShortcut)
})
</script>

<template>
  <a class="app-shell__skip" href="#contenu">Aller au contenu</a>
  <div class="app-shell">
    <AppSidebar v-model:drawer-open="drawerOpen" :drawer="drawer" />
    <div class="app-shell__main" :inert="drawer && drawerOpen">
      <TopBar ref="topBar" :title="title" :drawer="drawer" @menu="drawerOpen = true" />
      <main id="contenu" class="app-shell__content" tabindex="-1">
        <slot />
      </main>
    </div>
  </div>
  <FiltersPanel />
  <ToastRegion />
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.app-shell {
  display: flex;
  min-height: 100dvh;
}

.app-shell__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.app-shell__content {
  // Grows with its page: a zero basis let collapsible sections overflow the shell.
  flex: 1 0 auto;
  padding: var(--space-2) var(--space-8) var(--space-12);

  &:focus {
    outline: none;
  }
}

.app-shell__skip {
  position: fixed;
  z-index: var(--z-toast);
  inset-block-start: var(--space-2);
  inset-inline-start: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-text);
  font-weight: var(--font-weight-bold);
  translate: 0 -200%;

  &:focus-visible {
    translate: 0 0;
  }
}

@media (max-width: bp.$sidebar-drawer) {
  .app-shell__content {
    padding: var(--space-2) var(--space-4) var(--space-12);
  }
}
</style>
