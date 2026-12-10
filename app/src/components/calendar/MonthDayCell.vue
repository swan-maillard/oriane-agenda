<script setup lang="ts">
import { History } from 'lucide-vue-next'
import { computed } from 'vue'
import { formatLongDate, plural } from '@oriane/domain'
import { monthDayLink } from '@/components/planning/planningRoute'
import PriorityMark from '@/components/ui/PriorityMark.vue'
import StatusIcon from '@/components/ui/StatusIcon.vue'
import { PRIORITY } from '@/components/ui/taskLabels'
import { paletteStyle } from '@/styles/palette'
import type { DayChip, MonthDay } from './monthModel'

const SHOWN = 3
const { day, today, focused } = defineProps<{ day: MonthDay; today: string; focused: boolean }>()

const holiday = computed(() => (day.info.kind === 'holiday' ? (day.info.label ?? '') : ''))
const quiet = computed(() => day.info.kind === 'weekend' || !day.inMonth)
const name = computed(() => {
  const parts = [formatLongDate(day.date, today)]
  if (holiday.value) parts.push(`jour férié : ${holiday.value}`)
  else if (day.info.kind === 'weekend') parts.push('week-end')
  if (day.off) parts.push(day.off.label)
  const n = day.chips.reduce((sum, c) => sum + c.count, 0)
  parts.push(n === 0 ? 'aucune tâche' : plural(n, 'tâche'))
  const late = day.chips.filter((c) => c.late).length
  if (late > 0) parts.push(`dont ${late} en retard`)
  return parts.join(', ')
})
function tip(chip: DayChip) {
  const parts = [chip.title]
  if (chip.late) parts.push('En retard')
  if (chip.priority !== 'moderate')
    parts.push(`Priorité ${PRIORITY[chip.priority].label.toLowerCase()}`)
  if (chip.status === 'follow') parts.push('Suivi')
  if (chip.count > 1) parts.push(`${chip.count} occurrences`)
  if (chip.postponed)
    parts.push(`${chip.count > 1 ? 'reportées' : 'reportée'} après un jour non travaillé`)
  return parts.join(' · ')
}
// Four chips fit; past that, three and a count.
const shown = computed(() => day.chips.slice(0, day.chips.length > SHOWN + 1 ? SHOWN : SHOWN + 1))
const more = computed(() => day.chips.length - shown.value.length)
</script>

<template>
  <RouterLink
    :to="monthDayLink(day.date)"
    class="day"
    :class="{ 'day--quiet': quiet, 'day--today': day.isToday, 'day--off': day.off }"
    :data-date="day.date"
    :tabindex="focused ? 0 : -1"
    :aria-current="day.isToday ? 'date' : undefined"
  >
    <span class="visually-hidden">{{ name }}</span>
    <span class="day__head" aria-hidden="true">
      <span class="day__number">{{ Number(day.date.slice(8)) }}</span>
      <span v-if="holiday" class="day__holiday" :title="holiday">{{ holiday }}</span>
    </span>
    <span
      v-if="day.off"
      class="day__band"
      :class="{ 'day__band--start': day.off.start, 'day__band--end': day.off.end }"
      aria-hidden="true"
    >
      <span v-if="day.off.start" class="day__band-label" :data-tooltip="day.off.label">
        {{ day.off.label }}
      </span>
    </span>
    <span class="day__chips" aria-hidden="true">
      <span
        v-for="chip in shown"
        :key="chip.id"
        class="day__chip"
        :class="{ 'day__chip--virtual': chip.virtual, 'day__chip--late': chip.late }"
        :style="paletteStyle(chip.colorKey)"
        :data-tooltip="tip(chip)"
      >
        <History v-if="chip.late" class="day__chip-late" :size="12" :stroke-width="2.5" />
        <span class="day__chip-text">{{ chip.title }}</span>
        <span v-if="chip.count > 1" class="day__chip-count">×{{ chip.count }}</span>
        <StatusIcon v-if="chip.status === 'follow'" class="day__chip-cue" status="follow" />
        <PriorityMark
          v-if="chip.priority !== 'moderate'"
          class="day__chip-cue"
          :priority="chip.priority"
        />
      </span>
      <span v-if="more > 0" class="day__more">+{{ plural(more, 'autre') }}</span>
    </span>
  </RouterLink>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

// Cells sit `--space-1` apart (MonthGrid) with `--space-1` side padding; a band reaches half the gap.
$band-reach: calc(-1.5 * var(--space-1));

.day {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-height: 6rem;
  height: 100%;
  padding: var(--space-1) var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: inherit;
  text-decoration: none;

  &:hover {
    background: var(--color-hover);
    box-shadow: inset 0 0 0 var(--border-thin) var(--color-border-control);
  }

  &:hover .day__more {
    text-decoration: underline;
  }

  &--quiet {
    background: transparent;
    color: var(--color-text-muted);
  }

  &--today .day__number {
    background: var(--color-primary);
    border-color: var(--ink-primary);
    color: var(--color-text);
    font-weight: var(--font-weight-bold);
  }
}

.day__head {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-width: 0;
}

.day__number {
  display: inline-grid;
  flex: none;
  place-items: center;
  min-width: 1.5rem;
  height: 1.5rem;
  border: var(--border-thin) solid transparent;
  border-radius: var(--radius-pill);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.day__holiday {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-style: italic;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day__band {
  display: block;
  height: 1.125rem;
  margin-inline: $band-reach;
  background: var(--pastel-lilas);

  &--start {
    margin-inline-start: 0;
    border-start-start-radius: var(--radius-pill);
    border-end-start-radius: var(--radius-pill);
  }

  &--end {
    margin-inline-end: 0;
    border-start-end-radius: var(--radius-pill);
    border-end-end-radius: var(--radius-pill);
  }
}

// Drawn once, in the first cell of the span: columns differ in width, so it never runs over.
.day__band-label {
  display: block;
  overflow: hidden;
  padding-inline: var(--space-2);
  color: var(--color-text);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1.125rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day__chips {
  display: grid;
  gap: calc(var(--density-stack-gap) / 2);
  min-width: 0;
}

// The planning card in small: its tone, its edge, its cues (TaskCard).
.day__chip {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-width: 0;
  padding: 0 var(--space-1);
  border: var(--border-thin) solid var(--tone-line);
  border-radius: var(--radius-sm);
  background: var(--tone-bg);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  line-height: 1.375rem;
  white-space: nowrap;

  &--virtual {
    border-style: dashed;
    background: transparent;
    color: var(--color-text-muted);
  }

  &--late {
    border-color: var(--color-danger-line);
  }
}

.density-compact .day {
  min-height: 4.5rem;
}

.density-compact .day__chip {
  font-size: var(--font-size-xs);
  line-height: 1.125rem;
}

.day__chip-cue {
  flex: none;
}

.day__chip-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.day__chip-late {
  flex: none;
  color: var(--color-danger-ink);
}

.day__chip-count {
  flex: none;
  font-weight: var(--font-weight-medium);
  font-variant-numeric: tabular-nums;
}

.day__more {
  padding-inline: var(--space-1);
  color: var(--ink-primary);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
}

@media (max-width: bp.$sidebar-drawer) {
  .day {
    min-height: 4.5rem;
    padding: var(--space-1);
  }

  .day__holiday,
  .day__band-label,
  .day__chip-late,
  .day__chip-count,
  .day__chip-cue,
  .day__more {
    display: none;
  }

  .day__band {
    height: var(--space-1);
    margin-inline: calc(-1 * var(--space-1) - var(--space-1) / 2);
  }

  .day__band--start {
    margin-inline-start: 0;
  }

  .day__band--end {
    margin-inline-end: 0;
  }

  .day__chips {
    grid-auto-flow: column;
    justify-content: start;
    align-items: center;
    gap: var(--space-1);
  }

  .day__chip {
    width: 0.625rem;
    height: 0.625rem;
    padding: 0;
    border: var(--border-thin) solid var(--tone-line);
    border-radius: var(--radius-pill);
    background: var(--tone-line);
  }

  .day__chip-text {
    display: none;
  }
}

@media (forced-colors: active) {
  .day--today .day__number {
    outline: 2px solid CanvasText;
  }

  .day__band {
    border-block: 1px solid CanvasText;
  }
}
</style>
