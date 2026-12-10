<script setup lang="ts">
import { computed } from 'vue'
import { formatLongDate, SLOTS, type DayColumn, type ISODate, type Slot } from '@oriane/domain'
import LateList from './LateList.vue'
import SlotList from './SlotList.vue'
import SlotToggle from './SlotToggle.vue'
import { SLOT_LABELS } from './slots'

/** One day's late tasks then its half-days, labels on the left, cards side by side (§7.3, §7.4). */
const { day, today, collapsed, hideEmpty } = defineProps<{
  day: DayColumn
  today: ISODate
  collapsed: readonly Slot[]
  /** The list view leaves out empty half-days; the day's « + » replaces theirs. */
  hideEmpty?: boolean
}>()
defineEmits<{ toggle: [slot: Slot] }>()

const shown = computed(() => SLOTS.filter((s) => !hideEmpty || day.slots[s].length > 0))
// An empty half-day has nothing to hide: it stays open as a drop zone.
const folded = (slot: Slot) => collapsed.includes(slot) && day.slots[slot].length > 0
const long = computed(() => formatLongDate(day.date, today))
const name = (slot: Slot) => `${long.value}, ${SLOT_LABELS[slot].toLowerCase()}`
</script>

<template>
  <div class="day-slots">
    <LateList
      v-if="day.late.length"
      class="day-slots__late"
      layout="wrap"
      :label="`${long}, en retard à reprendre`"
      :items="day.late"
      :date="day.date"
    />
    <template v-for="slot in shown" :key="slot">
      <div class="day-slots__label">
        <SlotToggle
          :label="SLOT_LABELS[slot]"
          :expanded="!folded(slot)"
          :count="day.slots[slot].length"
          @toggle="$emit('toggle', slot)"
        />
      </div>
      <div class="day-slots__cell" role="group" :aria-label="name(slot)">
        <SlotList
          v-if="!folded(slot)"
          layout="wrap"
          :place="{ date: day.date, slot }"
          :items="day.slots[slot]"
          :add-label="`Ajouter le ${name(slot)}`"
        />
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.day-slots {
  display: grid;
  grid-template-columns: minmax(6rem, max-content) minmax(0, 1fr);
  column-gap: var(--space-3);
}

.day-slots__label,
.day-slots__cell {
  padding-block: var(--space-1);
  border-block-start: var(--border-thin) solid var(--color-hairline);
}

.day-slots__cell {
  min-width: 0;
}

// « En retard » spans the label and cell columns: the group titles itself.
.day-slots__late {
  grid-column: 1 / -1;
  margin-block-end: var(--space-2);
}

@media (max-width: bp.$sheet) {
  .day-slots {
    grid-template-columns: minmax(0, 1fr);
  }

  .day-slots__cell {
    border-block-start: 0;
  }

  .day-slots__cell:empty {
    display: none;
  }
}
</style>
