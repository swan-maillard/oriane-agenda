<script setup lang="ts">
import { isLate, plural, type ISODate, type PriorityGroup } from '@oriane/domain'
import { ArrowDown, ArrowUp, GripVertical, RotateCcw } from 'lucide-vue-next'
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import IconButton from '@/components/ui/IconButton.vue'
import type { MenuItem } from '@/components/ui/menuItem'
import { useProgressiveList } from '@/composables/useProgressiveList'
import ListTaskCard from './ListTaskCard.vue'
import { useDragReorder } from './useDragReorder'

const TITLES = { urgent: 'Urgentes', moderate: 'Modérées', low: 'Faibles' }
const EMPTY = {
  urgent: 'Aucune tâche urgente.',
  moderate: 'Aucune tâche modérée.',
  low: 'Aucune tâche faible.',
}

const {
  group,
  today,
  reorderable = true,
} = defineProps<{ group: PriorityGroup; today: ISODate; reorderable?: boolean }>()
const emit = defineEmits<{ reorder: [id: string, toIndex: number]; reset: [] }>()

const headingId = useId()
// The automatic order puts late tasks first (§5.3); the header says how many there are.
const late = computed(() => group.tasks.filter((t) => isLate(t, today)).length)
const shown = useProgressiveList(() => group.tasks)
const list = useTemplateRef<HTMLElement>('list')
const announcement = ref('')

function move(from: number, to: number) {
  const task = group.tasks[from]
  if (!task || to < 0 || to >= group.tasks.length) return
  emit('reorder', task.id, to)
  announcement.value = `${task.title} : position ${to + 1} sur ${group.tasks.length}.`
}

const drag = useDragReorder(list, move)

async function moveByKey(event: KeyboardEvent, index: number) {
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
  if (!step) return drag.handlers.onKeydown(event)
  event.preventDefault()
  move(index, index + step)
  const id = group.tasks[index]?.id
  await nextTick()
  list.value?.querySelector<HTMLElement>(`[data-grip="${id}"]`)?.focus()
}

function menuFor(index: number): MenuItem[] {
  if (!reorderable) return []
  const items: MenuItem[] = []
  if (index > 0) items.push({ id: 'up', label: 'Monter', icon: ArrowUp })
  if (index < group.tasks.length - 1)
    items.push({ id: 'down', label: 'Descendre', icon: ArrowDown })
  return items
}

function onMore(action: string, index: number) {
  if (action === 'up') move(index, index - 1)
  else if (action === 'down') move(index, index + 1)
}
</script>

<template>
  <section class="priority-group" :aria-labelledby="headingId">
    <div class="priority-group__header" :class="{ 'is-reorderable': reorderable }">
      <h2 :id="headingId" class="priority-group__title">
        {{ TITLES[group.priority] }}
        <CounterBadge :count="group.count" :label="plural(group.count, 'tâche')" />
        <span v-if="late > 0" class="priority-group__late">dont {{ late }} en retard</span>
      </h2>
      <AppButton
        v-if="group.manual"
        variant="ghost"
        size="sm"
        :icon="RotateCcw"
        @click="emit('reset')"
      >
        Revenir à l'ordre automatique
      </AppButton>
    </div>
    <p v-if="group.count === 0" class="priority-group__empty">{{ EMPTY[group.priority] }}</p>
    <ul v-else ref="list" class="priority-group__list">
      <li
        v-for="(task, index) in shown"
        :key="task.id"
        class="priority-row"
        :class="{
          'priority-row--grip': reorderable,
          'is-dragging': drag.dragging.value === index,
          [`mark-${drag.mark.value?.side}`]: drag.mark.value?.index === index,
        }"
        :style="
          drag.dragging.value === index ? { translate: `0 ${drag.offset.value}px` } : undefined
        "
      >
        <IconButton
          v-if="reorderable"
          class="priority-row__grip"
          size="sm"
          tooltip="none"
          :icon="GripVertical"
          :label="`Déplacer : ${task.title}. Flèches haut et bas pour changer l'ordre.`"
          :data-grip="task.id"
          v-on="{
            pointerdown: (e: PointerEvent) => drag.handlers.onPointerdown(e, index),
            pointermove: drag.handlers.onPointermove,
            pointerup: drag.handlers.onPointerup,
            pointercancel: drag.handlers.onPointercancel,
            keydown: (e: KeyboardEvent) => moveByKey(e, index),
          }"
        />
        <ListTaskCard
          hide-priority
          :task="task"
          :more-items="menuFor(index)"
          @more="(a) => onMore(a, index)"
        />
      </li>
    </ul>
    <p class="visually-hidden" role="status">{{ announcement }}</p>
  </section>
</template>

<style scoped lang="scss">
.priority-group {
  display: grid;
  gap: var(--space-2);
}

.priority-group__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1) var(--space-3);

  // Lines the heading up with the cards, past the grips' gutter.
  &.is-reorderable {
    padding-inline-start: calc(var(--target-min) + var(--space-1));
  }
}

.priority-group__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.priority-group__late {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-regular);
}

.priority-group__empty {
  color: var(--color-text-muted);
}

.priority-group__list {
  display: grid;
  gap: var(--density-stack-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.priority-row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--space-1);

  // The grip column exists only with the grip: without it (filters on) the card takes the row.
  &--grip {
    grid-template-columns: auto minmax(0, 1fr);
  }

  &.is-dragging {
    z-index: var(--z-sticky);
    opacity: 0.9;
    filter: drop-shadow(var(--shadow-raised));
  }

  &.mark-before::before,
  &.mark-after::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    height: 3px;
    border-radius: var(--radius-pill);
    background: var(--color-focus);
  }

  &.mark-before::before {
    inset-block-start: calc(var(--density-stack-gap) / -2 - 1.5px);
  }

  &.mark-after::after {
    inset-block-end: calc(var(--density-stack-gap) / -2 - 1.5px);
  }
}

.priority-row__grip {
  margin-block-start: var(--space-2);
  cursor: grab;
  touch-action: none;
  opacity: 0;
  transition: opacity var(--duration-fast) var(--ease-out);

  .priority-row:hover &,
  .priority-row:focus-within &,
  .priority-row.is-dragging & {
    opacity: 1;
  }

  @media (hover: none) {
    opacity: 1;
  }
}

// Three columns side by side (PrioritiesPage): each list scrolls on its own.
@container (min-width: 66rem) {
  .priority-group {
    align-content: start;
  }

  .priority-group__list {
    max-height: calc(100dvh - var(--topbar-height) - var(--space-12) * 2);
    overflow: hidden auto; // vertical only: a wide card must never scroll the column sideways
    overscroll-behavior: contain;
    padding: var(--space-1);
    margin: calc(-1 * var(--space-1));
    scrollbar-width: thin;
  }
}
</style>
