<script setup lang="ts">
import { formatDayMonth, type DueState, type ISODate, type Task } from '@oriane/domain'
import { ArrowDown, ArrowUp, MoveRight } from 'lucide-vue-next'
import { computed, nextTick } from 'vue'
import TaskCard from '@/components/ui/TaskCard.vue'
import type { MenuItem } from '@/components/ui/menuItem'
import { taskMoreItems, useTaskCardActions } from '@/composables/useTaskCardActions'
import { dragState, useTaskDrag } from '@/composables/useTaskDrag'
import { useDataStore } from '@/stores/data'
import { colorKeyFor } from '@/styles/palette'
import { lateSinceLabel } from '@/components/lists/cardModel'
import { useMoveTask, type CardPlace } from './moveTask'
import { openMoveDialog } from './moveDialog'

const props = defineProps<{
  task: Task
  /** Where the card is shown. */
  place: CardPlace
  /** The cards of the same list, in shown order (for « Monter », « Descendre »). */
  list: readonly Task[]
  due?: DueState
  originDate?: ISODate | null
  /** In the « En retard » group, which already says it: only « Prévue mardi ». */
  inLateGroup?: boolean
}>()

const data = useDataStore()
const card = useTaskCardActions()
const drag = useTaskDrag()
const mover = useMoveTask()

const category = computed(() => data.categories.find((c) => c.id === props.task.categoryId))
const colorKey = computed(() =>
  colorKeyFor(data.settings.colorMode, { ...props.task, categoryColor: category.value?.color }),
)
const carried = computed(() =>
  props.originDate ? lateSinceLabel(props.originDate, data.ctx().today) : undefined,
)
const index = computed(() => props.list.findIndex((t) => t.id === props.task.id))
const movable = computed(() => props.task.status !== 'done')
const items = computed<MenuItem[]>(() => {
  const shared = taskMoreItems(props.task)
  if (!movable.value) return shared
  const out: MenuItem[] = [{ id: 'move', label: 'Déplacer…', icon: MoveRight }]
  if (index.value > 0) out.push({ id: 'up', label: 'Monter', icon: ArrowUp })
  if (index.value >= 0 && index.value < props.list.length - 1)
    out.push({ id: 'down', label: 'Descendre', icon: ArrowDown })
  return [...out, ...shared]
})

async function refocus() {
  await nextTick()
  document
    .querySelector<HTMLElement>(`[data-drag-id="${props.task.id}"] [aria-haspopup="menu"]`)
    ?.focus()
}

function onMore(id: string) {
  if (id === 'move') openMoveDialog(props.task, props.place, () => props.list)
  else if (id === 'up' || id === 'down') {
    if (mover.shift(props.list, props.task.id, id === 'up' ? -1 : 1)) void refocus()
  } else card.onMore(props.task.id, id)
}

function onPointerDown(e: PointerEvent) {
  if (movable.value) {
    drag.onPointerDown(e, { task: props.task, from: props.place, source: () => props.list })
  }
}
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- the menu holds the keyboard equivalent -->
  <div
    class="planned-card"
    :class="{
      'planned-card--movable': movable,
      'planned-card--dragging': dragState.activeId === task.id,
    }"
    :data-drag-id="task.id"
    @pointerdown="onPointerDown"
  >
    <TaskCard
      :title="task.title"
      :status="task.status"
      :priority="task.priority"
      :color-key="colorKey"
      :category-name="category?.name"
      :category-color="category?.color"
      :show-category="data.settings.colorMode !== 'category'"
      :due-state="due ?? null"
      :due-label="task.dueDate ? formatDayMonth(task.dueDate) : undefined"
      :carried-from="inLateGroup ? undefined : carried"
      :show-date="inLateGroup && carried ? `Prévue ${carried}` : undefined"
      :more-items="items"
      @complete="card.onComplete(task.id, $event)"
      @open="card.onOpen(task.id)"
      @follow="card.onFollow(task.id)"
      @postpone="card.onPostpone(task.id)"
      @reminder="card.onReminder(task.id)"
      @more="onMore"
    />
  </div>
</template>

<style scoped lang="scss">
.planned-card {
  display: grid; // the card fills the row it shares with its neighbours
  min-width: 0;
  -webkit-touch-callout: none;

  &--movable {
    cursor: grab;
  }

  &--dragging {
    opacity: 0.4;
  }
}
</style>
