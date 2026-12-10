<script setup lang="ts">
import { dayHeading, formatLongDate, type DayColumn, type ISODate, type Slot } from '@oriane/domain'
import { Plus } from 'lucide-vue-next'
import IconButton from '@/components/ui/IconButton.vue'
import { useTaskSheet } from '@/composables/useTaskSheet'
import DayDone from './DayDone.vue'
import DaySlots from './DaySlots.vue'
import { offLabel } from './offDays'

/** §7.4 days one under the other. */
defineProps<{ days: DayColumn[]; today: ISODate; collapsed: readonly Slot[] }>()
defineEmits<{ toggle: [slot: Slot] }>()
const sheet = useTaskSheet()
</script>

<template>
  <div class="vertical-list">
    <section
      v-for="day in days"
      :key="day.date"
      class="vertical-list__day"
      :aria-labelledby="`jour-${day.date}`"
    >
      <h2 :id="`jour-${day.date}`" class="vertical-list__title">
        <RouterLink
          class="vertical-list__link"
          :class="{ 'vertical-list__link--today': day.isToday }"
          :to="{ name: 'jour', params: { date: day.date } }"
          :aria-current="day.isToday ? 'date' : undefined"
          >{{ dayHeading(day.date, today) }}</RouterLink
        >
        <span v-if="day.info.kind !== 'workday'" class="vertical-list__off">
          {{ offLabel(day.info) }}
        </span>
        <IconButton
          v-else
          class="vertical-list__add"
          size="sm"
          tooltip="none"
          :icon="Plus"
          :label="`Ajouter une tâche le ${formatLongDate(day.date, today)}`"
          @click="sheet.openCreate({ plannedDate: day.date, slot: 'none' })"
        />
      </h2>
      <p v-if="day.count === 0 && day.info.kind === 'workday'" class="vertical-list__empty">
        Rien de prévu.
      </p>
      <DaySlots
        hide-empty
        :day="day"
        :today="today"
        :collapsed="collapsed"
        @toggle="$emit('toggle', $event)"
      />
      <DayDone v-if="day.doneOn.length" :tasks="day.doneOn" :date="day.date" />
    </section>
  </div>
</template>

<style scoped lang="scss">
.vertical-list {
  display: grid;
  gap: var(--space-6);
}

.vertical-list__title {
  position: sticky;
  inset-block-start: var(--planning-sticky-top, 0);
  z-index: var(--z-sticky);
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2);
  padding-block: var(--space-2);
  background: var(--color-background);
  font-size: var(--font-size-lg);
}

.vertical-list__link {
  padding: var(--space-1) var(--space-2);
  margin-inline-start: calc(-1 * var(--space-2));
  border-radius: var(--radius-pill);
  color: var(--color-text);
  text-decoration: none;

  &:hover {
    background: var(--color-hover);
  }

  &--today {
    background: var(--color-primary);
  }
}

.vertical-list__add {
  margin-inline-start: auto;
}

.vertical-list__empty {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.vertical-list__off {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-regular);
}
</style>
