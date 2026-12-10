<script setup lang="ts">
import type { DueState, ISODate, Task } from '@oriane/domain'
import { Plus } from 'lucide-vue-next'
import { computed } from 'vue'
import IconButton from '@/components/ui/IconButton.vue'
import { dragState, useDropZone, zoneKey } from '@/composables/useTaskDrag'
import { useTaskSheet } from '@/composables/useTaskSheet'
import type { CardPlace } from './moveTask'
import PlannedCard from './PlannedCard.vue'

export interface SlotItem {
  task: Task
  due?: DueState
  originDate?: ISODate | null
}

const {
  place,
  items,
  addLabel,
  layout = 'stack',
} = defineProps<{
  place: CardPlace
  items: readonly SlotItem[]
  /** Accessible name of the « + » button; no button without it. */
  addLabel?: string
  /** `aligned`: a subgrid of its cell, the nth cards of neighbouring days share one row. */
  layout?: 'stack' | 'wrap' | 'aligned'
}>()

const tasks = computed(() => items.map((i) => i.task))
const key = computed(() => zoneKey(place))
useDropZone(() => ({ place, tasks: () => tasks.value }))

const marker = computed(() => (dragState.over?.key === key.value ? dragState.over.index : -1))
// The dragged card stays mounted (it owns the drag); positions count the other cards.
const rows = computed(() => {
  let n = 0
  return items.map((item) => ({
    item,
    position: item.task.id === dragState.activeId ? -1 : n++,
  }))
})
const others = computed(() => rows.value.filter((r) => r.position >= 0).length)
const sheet = useTaskSheet()
</script>

<template>
  <div
    class="slot-list"
    :class="[`slot-list--${layout}`, { 'slot-list--over': marker >= 0 }]"
    :data-drop-zone="key"
  >
    <template v-for="({ item, position }, i) in rows" :key="item.task.id">
      <span
        v-if="marker >= 0 && marker === position"
        class="slot-list__marker"
        :style="layout === 'aligned' ? { gridRow: i + 1 } : undefined"
        aria-hidden="true"
      />
      <PlannedCard
        :task="item.task"
        :place="place"
        :list="tasks"
        :due="item.due"
        :origin-date="item.originDate"
      />
    </template>
    <span
      v-if="marker >= 0 && marker >= others"
      class="slot-list__marker"
      :style="layout === 'aligned' ? { gridRow: rows.length + 1 } : undefined"
      aria-hidden="true"
    />
    <p v-if="!items.length && $slots.empty" class="slot-list__empty"><slot name="empty" /></p>
    <IconButton
      v-if="addLabel && place.date"
      class="slot-list__add"
      size="sm"
      tooltip="none"
      :icon="Plus"
      :label="addLabel"
      @click="sheet.openCreate({ plannedDate: place.date, slot: place.slot })"
    />
  </div>
</template>

<style scoped lang="scss">
.slot-list {
  display: flex;
  flex-direction: column;
  gap: var(--density-stack-gap);
  min-height: var(--control-height);
  padding: var(--space-1);
  border-radius: var(--radius-md);
  transition: background-color var(--duration-fast) var(--ease-out);

  &--wrap {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
    align-items: start;

    // Compact: the cards of one line share its height.
    .density-compact & {
      align-items: stretch;
    }
  }

  // The cell spans one row per card plus one for « + »; cards stretch to their row.
  &--aligned {
    position: relative;
    display: grid;
    grid-template-rows: subgrid;
    grid-row: 1 / -1;
    align-items: stretch;

    .slot-list__marker {
      position: absolute;
      inset-inline: 0;
      inset-block-start: calc(var(--density-stack-gap) / -2 - var(--space-1) / 2);
    }
  }

  &--over {
    background: var(--color-hover);
    box-shadow: inset 0 0 0 var(--border-thin) var(--color-border-control);
  }
}

// An empty list stays a drop target: a dashed frame says so.
.slot-list__empty {
  display: grid;
  place-items: center;
  min-height: var(--space-12);
  padding: var(--space-3);
  border: var(--border-thin) dashed var(--color-border-control);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  text-align: center;
}

.slot-list__marker {
  display: block;
  min-height: var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--color-focus);
}

.slot-list__add {
  align-self: flex-start;
  justify-self: start;
}
</style>
