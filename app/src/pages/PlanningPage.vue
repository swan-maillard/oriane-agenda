<script setup lang="ts">
import { CalendarRange } from 'lucide-vue-next'
import { formatMonthTitle, unplanned } from '@oriane/domain'
import { computed } from 'vue'
import MonthAgenda from '@/components/calendar/MonthAgenda.vue'
import MonthGrid from '@/components/calendar/MonthGrid.vue'
import { useMediaQuery } from '@/components/shell/useMediaQuery'
import LeaveNotice from '@/components/planning/LeaveNotice.vue'
import DayDetail from '@/components/planning/DayDetail.vue'
import MoveTaskDialog from '@/components/planning/MoveTaskDialog.vue'
import PlanningToolbar from '@/components/planning/PlanningToolbar.vue'
import UnplannedPanel from '@/components/planning/UnplannedPanel.vue'
import { useShellPrefs } from '@/components/shell/useShellPrefs'
import { usePlanning } from '@/components/planning/usePlanning'
import { useStickyTop } from '@/components/planning/useStickyTop'
import VerticalList from '@/components/planning/VerticalList.vue'
import WeekGrid from '@/components/planning/WeekGrid.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import { useSettingsActions } from '@/composables/useEntityActions'
import { useDataStore } from '@/stores/data'
import { useFiltersStore } from '@/stores/filters'

const data = useDataStore()
const filters = useFiltersStore()
const settings = useSettingsActions()
const p = usePlanning()
const stickyTop = useStickyTop()
const prefs = useShellPrefs()
// Until chosen once, open only where the week keeps room for its five columns.
const wideByDefault = window.matchMedia?.('(min-width: 1500px)').matches ?? true
const sideOpen = computed({
  get: () => prefs.unplannedSide ?? wideByDefault,
  set: (open: boolean) => (prefs.unplannedSide = open),
})
const sectionOpen = computed({
  get: () => prefs.unplannedSection,
  set: (open: boolean) => (prefs.unplannedSection = open),
})

const unplannedCount = computed(() => unplanned(p.tasks.value).length)
const phone = useMediaQuery('(max-width: 600px)')
const monthTitle = computed(() => {
  const t = formatMonthTitle(p.date.value)
  return t.charAt(0).toUpperCase() + t.slice(1)
})

function toggleCompact() {
  settings.set({ density: data.settings.density === 'compact' ? 'normal' : 'compact' })
}
</script>

<template>
  <div class="planning" :style="{ '--planning-sticky-top': `${stickyTop}px` }">
    <PlanningToolbar
      :view="p.view.value"
      :date="p.date.value"
      :week-start="p.weekStart.value"
      :today="p.today.value"
      :review-link="p.reviewLink.value"
      :panel="p.narrow.value ? null : sideOpen"
      :unplanned-count="unplannedCount"
      @view="p.setView"
      @step="p.step"
      @today="p.goToday"
      @pick="p.pick"
      @compact="toggleCompact"
      @panel="sideOpen = !sideOpen"
    />
    <LeaveNotice :warnings="p.leaveWarnings.value" :today="p.today.value" />
    <p v-if="data.loadError" class="planning__error" role="alert">
      Le planning n’a pas pu être chargé : {{ data.loadError }}
    </p>
    <div v-else-if="data.status !== 'ready'" class="planning__loading" aria-busy="true">
      <SkeletonBlock v-for="i in 3" :key="i" height="6rem" />
    </div>
    <div
      v-else
      class="planning__body"
      :class="{ 'planning__body--side': !p.narrow.value && sideOpen }"
    >
      <UnplannedPanel
        v-if="p.narrow.value"
        v-model:open="sectionOpen"
        class="planning__section"
        :tasks="p.tasks.value"
        :side="false"
      />
      <div class="planning__main">
        <EmptyState
          v-if="filters.active && p.tasks.value.length === 0"
          :icon="CalendarRange"
          title="Aucune tâche ne correspond aux filtres"
          >Modifiez ou effacez les filtres pour revoir votre planning.</EmptyState
        >
        <WeekGrid
          v-else-if="p.view.value === 'week'"
          :days="p.week.value"
          :today="p.today.value"
          :collapsed="p.collapsed.value"
          @toggle="p.toggleSlot"
        />
        <DayDetail
          v-else-if="p.view.value === 'day'"
          :day="p.day.value"
          :today="p.today.value"
          :back="p.backLink.value"
          :collapsed="p.collapsed.value"
          @toggle="p.toggleSlot"
        />
        <template v-else-if="p.view.value === 'month'">
          <MonthAgenda v-if="phone" :weeks="p.month.value" :today="p.today.value" />
          <MonthGrid
            v-else
            :weeks="p.month.value"
            :today="p.today.value"
            :label="monthTitle"
            @shift="p.step($event > 0 ? 1 : -1)"
          />
        </template>
        <VerticalList
          v-else
          :days="p.vertical.value"
          :today="p.today.value"
          :collapsed="p.collapsed.value"
          @toggle="p.toggleSlot"
        />
      </div>
      <UnplannedPanel v-if="!p.narrow.value && sideOpen" :tasks="p.tasks.value" side />
    </div>
    <MoveTaskDialog />
  </div>
</template>

<style scoped lang="scss">
.planning__body {
  display: grid;
  gap: var(--space-4);

  &--side {
    grid-template-columns: minmax(0, 1fr) minmax(12rem, 15rem);
    align-items: start;
  }
}

.planning__main {
  min-width: 0;
}

.planning__loading {
  display: grid;
  gap: var(--space-3);
}

.planning__error {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-danger-soft);
}
</style>
