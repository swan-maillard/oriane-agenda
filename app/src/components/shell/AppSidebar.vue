<script setup lang="ts">
import { Lock, PanelLeftClose, PanelLeftOpen, X } from 'lucide-vue-next'
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { trapTab } from '@/components/ui/useFocusTrap'
import { useDataStore } from '@/stores/data'
import { NAVIGATION, navBadges } from './navigation'
import { shellStatus, useShellPrefs } from './useShellPrefs'

const { drawer } = defineProps<{ drawer: boolean }>()
const drawerOpen = defineModel<boolean>('drawerOpen', { default: false })
const prefs = useShellPrefs()
const root = useTemplateRef<HTMLElement>('root')

const collapsed = () => !drawer && prefs.sidebarCollapsed
const data = useDataStore()
const badges = computed(() => navBadges(data.tasks, data.ctx().today))
const nameOf = (name: string, title: string) => {
  const badge = badges.value[name]
  return badge ? `${title}, ${badge.label}` : title
}

watch(drawerOpen, async (open) => {
  if (!open || !drawer) return
  await nextTick()
  root.value?.querySelector<HTMLElement>('a')?.focus()
})

function onKeydown(event: KeyboardEvent) {
  if (!drawer || !drawerOpen.value || !root.value) return
  if (event.key === 'Escape') drawerOpen.value = false
  else trapTab(event, root.value)
}
</script>

<template>
  <div
    v-if="drawer && drawerOpen"
    class="app-sidebar__backdrop"
    aria-hidden="true"
    @click="drawerOpen = false"
  />
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Tab trap and Escape -->
  <aside
    ref="root"
    class="app-sidebar"
    :class="{
      'app-sidebar--collapsed': collapsed(),
      'app-sidebar--drawer': drawer,
      'is-open': drawerOpen,
    }"
    :role="drawer && drawerOpen ? 'dialog' : undefined"
    :aria-modal="drawer && drawerOpen ? 'true' : undefined"
    :aria-label="drawer && drawerOpen ? 'Menu' : undefined"
    @keydown="onKeydown"
  >
    <div class="app-sidebar__head">
      <span class="app-sidebar__brand">
        <img src="/icons/icon.svg" width="28" height="28" alt="" />
        <span class="app-sidebar__label">Agenda</span>
      </span>
      <IconButton
        v-if="drawer"
        :icon="X"
        label="Fermer le menu"
        tooltip="none"
        @click="drawerOpen = false"
      />
      <IconButton
        v-else
        :icon="prefs.sidebarCollapsed ? PanelLeftOpen : PanelLeftClose"
        :label="prefs.sidebarCollapsed ? 'Déplier le menu' : 'Réduire le menu'"
        :tooltip="prefs.sidebarCollapsed ? 'end' : 'below'"
        @click="prefs.sidebarCollapsed = !prefs.sidebarCollapsed"
      />
    </div>
    <nav class="app-sidebar__nav" aria-label="Menu principal">
      <ul class="app-sidebar__list">
        <li v-for="entry in NAVIGATION" :key="entry.name">
          <RouterLink
            :to="entry.path"
            class="app-sidebar__link"
            :aria-label="collapsed() ? nameOf(entry.name, entry.title) : undefined"
            :data-tooltip="collapsed() ? nameOf(entry.name, entry.title) : undefined"
            data-tooltip-side="end"
            @click="drawerOpen = false"
          >
            <component :is="entry.icon" :size="20" aria-hidden="true" />
            <span class="app-sidebar__label">{{ entry.title }}</span>
            <CounterBadge
              v-if="badges[entry.name] && !collapsed()"
              class="app-sidebar__badge"
              :class="{ 'app-sidebar__badge--late': badges[entry.name]!.late }"
              :data-tooltip="badges[entry.name]!.label"
              :count="badges[entry.name]!.count"
              :label="badges[entry.name]!.label"
            />
          </RouterLink>
        </li>
      </ul>
    </nav>
    <div v-if="shellStatus.lock" class="app-sidebar__account">
      <button
        type="button"
        class="app-sidebar__link app-sidebar__lock"
        :aria-label="collapsed() ? 'Verrouiller' : undefined"
        :data-tooltip="collapsed() ? 'Verrouiller' : undefined"
        data-tooltip-side="end"
        @click="shellStatus.lock?.()"
      >
        <Lock :size="20" aria-hidden="true" />
        <span class="app-sidebar__label">Verrouiller</span>
      </button>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.app-sidebar {
  position: sticky;
  inset-block-start: 0;
  z-index: var(--z-sidebar);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: var(--sidebar-width);
  height: 100dvh;
  padding: var(--space-4) var(--space-3);
  background: var(--color-sidebar);
  border-inline-end: var(--border-thin) solid var(--color-hairline);
  overflow-y: auto;
  overscroll-behavior: contain;
  transition: width var(--duration-base) var(--ease-out);

  &--collapsed {
    width: var(--sidebar-width-collapsed);

    .app-sidebar__label {
      display: none;
    }

    .app-sidebar__head {
      flex-direction: column;
    }

    .app-sidebar__link {
      justify-content: center;
      padding: 0;
    }

    .app-sidebar__account {
      justify-content: center;
    }
  }

  &--drawer {
    position: fixed;
    inset-block: 0;
    inset-inline-start: 0;
    width: min(18rem, 85vw);
    box-shadow: var(--shadow-overlay);
    translate: -100% 0;
    visibility: hidden;
    transition:
      translate var(--duration-base) var(--ease-out),
      visibility var(--duration-base);

    &.is-open {
      translate: 0 0;
      visibility: visible;
    }
  }
}

.app-sidebar__backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-sidebar);
  background: var(--color-backdrop);
}

.app-sidebar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding-inline-start: var(--space-2);
}

.app-sidebar__brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);

  .app-sidebar--collapsed & {
    display: none;
  }
}

.app-sidebar__nav {
  flex: 1;
}

.app-sidebar__list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.app-sidebar__link {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2.75rem;
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  color: var(--color-text);
  font-weight: var(--font-weight-medium);
  text-decoration: none;
  white-space: nowrap;

  svg {
    flex: none;
    color: var(--color-text-muted);
  }

  &:hover {
    background: var(--color-hover);
  }

  // Current page: rose pill plus bold label, never colour alone.
  &[aria-current='page'] {
    background: var(--color-primary);
    font-weight: var(--font-weight-bold);

    svg {
      color: var(--color-text);
    }
  }
}

.app-sidebar__badge {
  margin-inline-start: auto;

  &--late {
    background: var(--color-danger-soft);
  }
}

.app-sidebar__lock {
  width: 100%;
  border: 0;
  background: transparent;
  font: inherit;
  font-weight: var(--font-weight-medium);
  cursor: pointer;
}

.app-sidebar__account {
  display: grid;
  padding-block-start: var(--space-2);
  border-top: var(--border-thin) solid var(--color-hairline);
}

@media (forced-colors: active) {
  .app-sidebar__link[aria-current='page'] {
    outline: 2px solid Highlight;
  }
}
</style>
