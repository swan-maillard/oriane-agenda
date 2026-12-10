<script setup lang="ts">
import { addDays, type ISODate } from '@oriane/domain'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { weekDistance, weekRange } from './reviewModel'

const { weekStart, today, current, workdays } = defineProps<{
  weekStart: ISODate
  today: ISODate
  workdays: readonly number[]
  /** Monday of the current week. */
  current: ISODate
}>()
const emit = defineEmits<{ go: [weekStart: ISODate] }>()

const isCurrent = computed(() => weekStart === current)
const range = computed(() => weekRange(weekStart, workdays, today))
const distance = computed(() => weekDistance(weekStart, current))
</script>

<template>
  <nav class="week-nav" aria-label="Choix de la semaine">
    <div class="week-nav__buttons">
      <IconButton
        :icon="ChevronLeft"
        label="Semaine précédente"
        @click="emit('go', addDays(weekStart, -7))"
      />
      <AppButton variant="secondary" size="sm" @click="emit('go', current)">
        Cette semaine
      </AppButton>
      <IconButton
        :icon="ChevronRight"
        label="Semaine suivante"
        :class="{ 'week-nav__off': isCurrent }"
        :disabled="isCurrent"
        @click="emit('go', addDays(weekStart, 7))"
      />
    </div>
    <h2 class="week-nav__range" aria-live="polite">
      <span class="week-nav__distance">{{ distance }}</span>
      {{ range }}
    </h2>
  </nav>
</template>

<style scoped lang="scss">
.week-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
}

.week-nav__buttons {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.week-nav__range {
  display: grid;
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.week-nav__distance {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

.week-nav__off {
  opacity: 0.4;
}
</style>
