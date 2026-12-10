<script setup lang="ts">
import { dayHeading, type DayView, type ISODate, type PlacedTask, type Slot } from '@oriane/domain'
import { ArrowLeft } from 'lucide-vue-next'
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import DayDone from './DayDone.vue'
import DaySlots from './DaySlots.vue'
import PlannedCard from './PlannedCard.vue'

/** §7.3 one day, larger: late tasks to pick up, its half-days, follow-ups due. */
const { day, today, collapsed } = defineProps<{
  day: DayView
  today: ISODate
  collapsed: readonly Slot[]
  /** « Retour à la semaine », or « Retour au mois » for a day opened from the month. */
  back: { to: RouteLocationRaw; label: string }
}>()
defineEmits<{ toggle: [slot: Slot] }>()

const title = computed(() => dayHeading(day.date, today))
const tasksOf = (items: PlacedTask[]) => items.map((p) => p.task)
</script>

<template>
  <div class="day-detail">
    <div class="day-detail__head">
      <h2 class="day-detail__title">
        {{ title }}
        <span v-if="day.info.kind !== 'workday'" class="day-detail__off">
          · {{ day.info.label ?? 'Jour non travaillé' }}
        </span>
      </h2>
      <RouterLink class="day-detail__back" :to="back.to">
        <ArrowLeft :size="16" aria-hidden="true" />{{ back.label }}
      </RouterLink>
    </div>
    <DaySlots :day="day" :today="today" :collapsed="collapsed" @toggle="$emit('toggle', $event)" />
    <section v-if="day.followUps.length" class="day-detail__extra" aria-labelledby="suivis">
      <h2 id="suivis" class="day-detail__subtitle">
        Suivis prévus ce jour <CounterBadge :count="day.followUps.length" />
      </h2>
      <div class="day-detail__cards">
        <PlannedCard
          v-for="p in day.followUps"
          :key="p.task.id"
          :task="p.task"
          :place="{ date: day.date, slot: p.task.slot }"
          :list="tasksOf(day.followUps)"
          :due="p.due"
          :origin-date="p.originDate"
        />
      </div>
    </section>
    <DayDone v-if="day.doneOn.length" :tasks="day.doneOn" :date="day.date" :level="2" />
  </div>
</template>

<style scoped lang="scss">
.day-detail {
  display: grid;
  gap: var(--space-4);
}

.day-detail__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-4);
}

.day-detail__title {
  font-size: var(--font-size-lg);
}

.day-detail__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--ink-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
}

.day-detail__off {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-regular);
}

.day-detail__subtitle {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-block-end: var(--space-2);
  font-size: var(--font-size-md);
}

.day-detail__cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
  gap: var(--density-stack-gap);
}
</style>
