<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useRoute } from 'vue-router'
import AppearanceSection from '@/components/settings/AppearanceSection.vue'
import CategoriesSection from '@/components/settings/CategoriesSection.vue'
import DataSection from '@/components/settings/DataSection.vue'
import TrashSection from '@/components/settings/TrashSection.vue'
import WorkSection from '@/components/settings/WorkSection.vue'
import { SETTINGS_SECTIONS, sectionOf } from '@/components/settings/settingsModel'
import { useMediaQuery } from '@/components/shell/useMediaQuery'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import { useAppUpdate } from '@/composables/useAppUpdate'

// Wide: a list of sections on the left, one section on the right. Narrow: folded sections.
const wide = useMediaQuery('(min-width: 901px)')
const route = useRoute()
const current = computed(() => sectionOf(route.query.section))
const titleId = useId()
const open = ref<Record<string, boolean>>({ [current.value]: true })
const { appVersion } = useAppUpdate()
</script>

<template>
  <div v-if="wide" class="settings settings--wide">
    <nav class="settings__nav" aria-label="Sections des paramètres">
      <ul>
        <li v-for="s in SETTINGS_SECTIONS" :key="s.id">
          <RouterLink
            :to="{ query: { section: s.id } }"
            replace
            class="settings__nav-link"
            :aria-current="s.id === current ? 'page' : undefined"
            >{{ s.title }}</RouterLink
          >
        </li>
      </ul>
      <p v-if="appVersion" class="settings__version">Version {{ appVersion }}</p>
    </nav>
    <section class="settings__pane" :aria-labelledby="titleId">
      <h2 :id="titleId" class="settings__title">
        {{ SETTINGS_SECTIONS.find((s) => s.id === current)?.title }}
      </h2>
      <AppearanceSection v-if="current === 'apparence'" />
      <WorkSection v-else-if="current === 'organisation'" />
      <CategoriesSection v-else-if="current === 'categories'" />
      <DataSection v-else-if="current === 'donnees'" />
      <TrashSection v-else />
    </section>
  </div>
  <div v-else class="settings">
    <DisclosureSection
      v-for="s in SETTINGS_SECTIONS"
      :key="s.id"
      :open="open[s.id] ?? false"
      :title="s.title"
      :level="2"
      @update:open="open[s.id] = $event"
    >
      <AppearanceSection v-if="s.id === 'apparence'" />
      <WorkSection v-else-if="s.id === 'organisation'" />
      <CategoriesSection v-else-if="s.id === 'categories'" />
      <DataSection v-else-if="s.id === 'donnees'" />
      <TrashSection v-else />
    </DisclosureSection>
    <p v-if="appVersion" class="settings__version">Version {{ appVersion }}</p>
  </div>
</template>

<style scoped lang="scss">
.settings {
  display: grid;
  gap: var(--space-2);
  max-width: 44rem;
}

.settings--wide {
  grid-template-columns: 13rem minmax(0, 1fr);
  align-items: start;
  gap: var(--space-8);
  max-width: 75rem;
}

.settings__nav {
  position: sticky;
  // Equal to its place at rest (shell top padding): a short section cannot nudge it.
  inset-block-start: calc(var(--topbar-height) + var(--space-2));

  ul {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
}

.settings__nav-link {
  display: flex;
  align-items: center;
  min-height: var(--control-height);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  color: var(--color-text);
  text-decoration: none;

  &:hover {
    background: var(--color-hover);
  }

  &[aria-current='page'] {
    background: var(--color-selected);
    font-weight: var(--font-weight-medium);
  }
}

.settings__pane {
  display: grid;
  gap: var(--space-4);
  align-content: start;
  min-width: 0;
  max-width: 52rem;
}

.settings__title {
  margin: 0;
  font-size: var(--font-size-lg);
}

.settings__version {
  margin: var(--space-2) 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
