<script setup lang="ts">
import {
  formatLongDate,
  plural,
  SLOTS,
  type DayColumn,
  type ISODate,
  type Slot,
} from '@oriane/domain'
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import DayDone from './DayDone.vue'
import DayHeader from './DayHeader.vue'
import LateList from './LateList.vue'
import SlotList from './SlotList.vue'
import SlotToggle from './SlotToggle.vue'
import { useDataStore } from '@/stores/data'
import { SLOT_LABELS } from './slots'

const { days, today, collapsed } = defineProps<{
  days: DayColumn[]
  today: ISODate
  collapsed: readonly Slot[]
}>()
defineEmits<{ toggle: [slot: Slot] }>()

// Day headers and rows are two grids with the same columns: the headers stay sticky under the
// top bar while the rows scroll sideways when the columns no longer fit. Past days are narrow:
// their tasks have moved to today.
const columns = computed(() =>
  [
    'var(--week-label-width)',
    ...days.map((d) =>
      d.info.kind !== 'workday'
        ? 'minmax(var(--week-off-min), 0.6fr)'
        : d.date < today
          ? 'minmax(var(--week-past-min), 0.4fr)'
          : 'minmax(var(--week-day-min), 1fr)',
    ),
  ].join(' '),
)
const head = useTemplateRef<HTMLElement>('head')
const body = useTemplateRef<HTMLElement>('body')
function follow(from: HTMLElement | null, to: HTMLElement | null) {
  if (from && to && to.scrollLeft !== from.scrollLeft) to.scrollLeft = from.scrollLeft
}
// Each week starts on its first day, or with today in view.
function placeScroll() {
  if (!body.value) return
  body.value.scrollLeft = 0
  const today = body.value.querySelector('.week-grid__cell--today')
  if (!today) return
  const overflow = today.getBoundingClientRect().right - body.value.getBoundingClientRect().right
  if (overflow > 0) body.value.scrollLeft = overflow
}
onMounted(placeScroll)
watch(() => days[0]?.date, placeScroll, { flush: 'post' })
const withDone = computed(() => days.some((d) => d.doneOn.length > 0))
const late = computed(() => days.some((d) => d.late.length > 0))
const total = (slot: Slot) => days.reduce((n, d) => n + d.slots[slot].length, 0)
// An empty half-day has nothing to hide: it stays open as a drop zone.
const folded = (slot: Slot) => collapsed.includes(slot) && total(slot) > 0
const long = (date: ISODate) => formatLongDate(date, today)
// Compact: one grid row per card (and one for « + »), shared by the days, so the nth cards line
// up at one height. Normal: each day stacks its cards at their own height.
const data = useDataStore()
const aligned = computed(() => data.settings.density === 'compact')
const span = (n: number) => ({ gridRow: `span ${Math.max(n, 1)}` })
const slotSpan = (slot: Slot) =>
  span(aligned.value && !folded(slot) ? Math.max(...days.map((d) => d.slots[slot].length)) + 1 : 1)
</script>

<template>
  <div class="week-grid">
    <div ref="head" class="week-grid__head" @scroll="follow(head, body)">
      <div class="week-grid__row" :style="{ gridTemplateColumns: columns }">
        <div class="week-grid__corner" />
        <DayHeader
          v-for="day in days"
          :key="day.date"
          :day="day"
          :today="today"
          :past="day.date < today"
        />
      </div>
    </div>
    <div ref="body" class="week-grid__body" @scroll="follow(body, head)">
      <div class="week-grid__row" :style="{ gridTemplateColumns: columns }">
        <!-- Only the day that holds late tasks shows them; the others leave the row blank. -->
        <template v-if="late">
          <div class="week-grid__label week-grid__label--late" />
          <div
            v-for="day in days"
            :key="`${day.date}-late`"
            class="week-grid__late"
            :class="{ 'week-grid__cell--today': day.isToday }"
          >
            <LateList
              v-if="day.late.length"
              :label="`${long(day.date)}, en retard à reprendre`"
              :items="day.late"
              :date="day.date"
            />
          </div>
        </template>
        <template v-for="slot in SLOTS" :key="slot">
          <div class="week-grid__label" :style="slotSpan(slot)">
            <SlotToggle
              :label="SLOT_LABELS[slot]"
              :expanded="!folded(slot)"
              :count="total(slot)"
              @toggle="$emit('toggle', slot)"
            />
          </div>
          <div
            v-for="day in days"
            :key="`${day.date}-${slot}`"
            role="group"
            class="week-grid__cell"
            :class="{
              'week-grid__cell--today': day.isToday,
              'week-grid__cell--past': day.date < today,
            }"
            :aria-label="`${long(day.date)}, ${SLOT_LABELS[slot].toLowerCase()}`"
            :style="slotSpan(slot)"
          >
            <p v-if="folded(slot)" class="week-grid__folded">
              {{ day.slots[slot].length ? plural(day.slots[slot].length, 'tâche') : '' }}
            </p>
            <SlotList
              v-else
              :layout="aligned ? 'aligned' : 'stack'"
              :place="{ date: day.date, slot }"
              :items="day.slots[slot]"
              :add-label="`Ajouter le ${long(day.date)}, ${SLOT_LABELS[slot].toLowerCase()}`"
            />
          </div>
        </template>
        <template v-if="withDone">
          <div class="week-grid__label" />
          <div v-for="day in days" :key="`${day.date}-done`" class="week-grid__cell">
            <DayDone v-if="day.doneOn.length" :tasks="day.doneOn" :date="day.date" />
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.week-grid {
  --week-label-width: 6.5rem;
  --week-day-min: 9rem;
  --week-past-min: 5.5rem;
  --week-off-min: 6rem;
}

.week-grid__head {
  position: sticky;
  inset-block-start: var(--planning-sticky-top, 0);
  z-index: var(--z-sticky);
  overflow: hidden;
  background: var(--color-background);
}

.week-grid__body {
  overflow-x: auto;
  overscroll-behavior-x: contain;
}

.week-grid__row {
  display: grid;
  column-gap: var(--space-2);
}

// Row labels stay in view while the days scroll sideways.
.week-grid__corner,
.week-grid__label {
  position: sticky;
  inset-inline-start: 0;
  z-index: 1;
  background: var(--color-background);
}

.week-grid__label {
  padding-block: var(--space-2);
  border-block-start: var(--border-thin) solid var(--color-hairline);
}

.week-grid__cell {
  display: grid;
  grid-template-rows: subgrid;
  min-width: 0;
  padding-block: var(--space-1);
  border-block-start: var(--border-thin) solid var(--color-hairline);

  &--today {
    background: var(--color-sidebar);
    border-radius: var(--radius-sm);
  }
}

// « En retard »: no hairline above, the group frames itself.
.week-grid__label--late {
  border-block-start: 0;
}

.week-grid__late {
  min-width: 0;
  padding-block: var(--space-1);
}

.week-grid__folded {
  padding: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

@media (hover: hover) {
  .week-grid__cell :deep(.slot-list__add) {
    opacity: 0;
  }

  .week-grid__cell:hover :deep(.slot-list__add),
  .week-grid__cell :deep(.slot-list__add:focus-visible) {
    opacity: 1;
  }
}
</style>
