<script setup lang="ts">
import { dueState, unplanned, type Task } from '@oriane/domain'
import { Plus } from 'lucide-vue-next'
import { computed } from 'vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { useTaskSheet } from '@/composables/useTaskSheet'
import { useDataStore } from '@/stores/data'
import SlotList from './SlotList.vue'

/** §7.5 tasks without a date: a side panel on wide screens, a folding section otherwise. */
const { tasks, side } = defineProps<{ tasks: readonly Task[]; side: boolean }>()
const open = defineModel<boolean>('open', { default: false })

const data = useDataStore()
const sheet = useTaskSheet()
const items = computed(() => {
  const today = data.ctx().today
  return unplanned(tasks).map((task) => ({ task, due: dueState(task, today, data.calendar) }))
})
</script>

<template>
  <aside
    v-if="side"
    id="a-planifier-panneau"
    class="unplanned unplanned--side"
    aria-labelledby="a-planifier"
  >
    <div class="unplanned__box">
      <header class="unplanned__header">
        <h2 id="a-planifier" class="unplanned__title">
          À planifier <CounterBadge :count="items.length" />
        </h2>
        <IconButton
          size="sm"
          :icon="Plus"
          label="Ajouter une tâche à planifier"
          tooltip="end"
          @click="sheet.openCreate({ plannedDate: null })"
        />
      </header>
      <SlotList class="unplanned__list" :place="{ date: null, slot: 'none' }" :items="items">
        <template #empty>Aucune tâche sans date.</template>
      </SlotList>
    </div>
  </aside>
  <DisclosureSection
    v-else
    v-model:open="open"
    title="À planifier"
    :count="items.length"
    :level="2"
  >
    <div class="unplanned unplanned--section">
      <SlotList :place="{ date: null, slot: 'none' }" :items="items" layout="wrap">
        <template #empty>Aucune tâche sans date.</template>
      </SlotList>
    </div>
  </DisclosureSection>
</template>

<style scoped lang="scss">
.unplanned {
  display: grid;
  align-content: start;

  // As tall as the week; its box stays in view with its own scroll, so a card can be dragged
  // to the bottom of the week and dropped back anywhere in the panel.
  &--side {
    align-self: stretch;
  }

  // Folded above the days on narrow screens: open, it stays short and scrolls inside.
  &--section {
    max-height: 40dvh;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
}

.unplanned__box {
  position: sticky;
  inset-block-start: var(--planning-sticky-top, 0);
  display: flex;
  flex-direction: column;
  height: min(100%, calc(100dvh - var(--planning-sticky-top, 0px) - var(--space-4)));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 var(--space-2) var(--space-2);
  border-radius: var(--radius-lg);
  background: var(--color-sidebar);
}

.unplanned__list {
  flex: 1;
}

.unplanned__header {
  position: sticky;
  inset-block-start: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-3) var(--space-1) var(--space-2);
  background: var(--color-sidebar);
}

.unplanned__title {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-md);
}
</style>
