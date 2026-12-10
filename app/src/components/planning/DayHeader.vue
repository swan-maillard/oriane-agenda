<script setup lang="ts">
import {
  formatDayMonth,
  formatLongDate,
  formatWeekdayName,
  type DayColumn,
  type ISODate,
} from '@oriane/domain'
import { Plus } from 'lucide-vue-next'
import { computed } from 'vue'
import IconButton from '@/components/ui/IconButton.vue'
import { useTaskSheet } from '@/composables/useTaskSheet'
import { offLabel } from './offDays'

/** A past day of the week is a narrow, muted column: short weekday, no « + ». */
const {
  day,
  today,
  past = false,
} = defineProps<{
  day: DayColumn
  today: ISODate
  past?: boolean
}>()
const sheet = useTaskSheet()

const off = computed(() => offLabel(day.info))
const long = computed(() => formatLongDate(day.date, today))
const weekday = computed(() => {
  const name = formatWeekdayName(day.date)
  return past ? `${name.slice(0, 3)}.` : name
})
</script>

<template>
  <div
    class="day-header"
    :class="{ 'day-header--today': day.isToday, 'day-header--off': off, 'day-header--past': past }"
  >
    <h2 class="day-header__title">
      <RouterLink
        class="day-header__link"
        :to="{ name: 'jour', params: { date: day.date } }"
        :aria-current="day.isToday ? 'date' : undefined"
      >
        <span class="day-header__weekday">{{ weekday }}</span>
        <span class="day-header__date">{{ formatDayMonth(day.date) }}</span>
      </RouterLink>
    </h2>
    <p v-if="off" class="day-header__off">{{ off }}</p>
    <IconButton
      v-else-if="!past"
      class="day-header__add"
      size="sm"
      tooltip="none"
      :icon="Plus"
      :label="`Ajouter une tâche le ${long}`"
      @click="sheet.openCreate({ plannedDate: day.date, slot: 'none' })"
    />
  </div>
</template>

<style scoped lang="scss">
.day-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-1);
  min-width: 0;
  padding-block: var(--density-row-pad);
}

.day-header__title {
  min-width: 0;
  font-size: var(--font-size-md);
}

.day-header__link {
  position: relative;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: var(--space-1);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-pill);
  color: var(--color-text);
  text-decoration: none;

  &:hover {
    background: var(--color-hover);
  }

  .day-header--today & {
    background: var(--color-primary);
  }

  .day-header--past & {
    flex-wrap: nowrap;
    color: var(--color-text-muted);
    white-space: nowrap;
  }
}

.day-header__weekday {
  font-weight: var(--font-weight-bold);
  text-transform: capitalize;

  .day-header--past & {
    font-weight: var(--font-weight-medium);
  }
}

.day-header__date {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);

  .day-header--today & {
    color: var(--color-text);
  }
}

.day-header__off {
  padding-inline: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

@media (forced-colors: active) {
  .day-header--today .day-header__link {
    outline: 2px solid CanvasText;
  }
}
</style>
