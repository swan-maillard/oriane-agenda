<script setup lang="ts">
import type { Task } from '@oriane/domain'
import { computed } from 'vue'
import TaskCard from '@/components/ui/TaskCard.vue'
import type { MenuItem } from '@/components/ui/menuItem'
import { taskMoreItems, useTaskCardActions } from '@/composables/useTaskCardActions'
import { useDataStore } from '@/stores/data'
import { cardModel, completedAtLabel } from './cardModel'

const {
  task,
  moreItems = [],
  showPlannedDate = true,
  showCategory = true,
  hidePriority = false,
  hideFollowChip = false,
  showCompletedAt = false,
  plainDone = false,
  note,
} = defineProps<{
  task: Task
  moreItems?: MenuItem[]
  showPlannedDate?: boolean
  /** `false`: no category label, the group or tile already names it. */
  showCategory?: boolean
  /** No priority mark, the group already names it. */
  hidePriority?: boolean
  /** No « Suivi » label, the page lists follow-ups only. */
  hideFollowChip?: boolean
  /** « Terminée à 9 h 30 » on a done task. */
  showCompletedAt?: boolean
  /** A done task without strike-through, on the page of done tasks. */
  plainDone?: boolean
  /** Muted line under the card's details. */
  note?: string
}>()
const emit = defineEmits<{ more: [action: string, id: string] }>()

const data = useDataStore()
const actions = useTaskCardActions()
const model = computed(() => {
  const m = cardModel(
    task,
    {
      today: data.ctx().today,
      calendar: data.calendar,
      categories: data.categories,
      mode: data.settings.colorMode,
    },
    showPlannedDate,
  )
  return {
    ...m,
    showCategory,
    hidePriority,
    hideFollowChip,
    plainDone,
    note,
    completedLabel: showCompletedAt ? completedAtLabel(task.completedAt) : undefined,
  }
})
const shared = computed(() => taskMoreItems(task))
const items = computed(() => [...moreItems, ...shared.value])

function onMore(itemId: string) {
  if (shared.value.some((i) => i.id === itemId)) actions.onMore(task.id, itemId)
  else emit('more', itemId, task.id)
}
</script>

<template>
  <TaskCard
    v-bind="model"
    :more-items="items"
    @complete="actions.onComplete(task.id, $event)"
    @open="actions.onOpen(task.id)"
    @follow="actions.onFollow(task.id)"
    @postpone="actions.onPostpone(task.id)"
    @reminder="actions.onReminder(task.id)"
    @more="onMore"
  />
</template>
