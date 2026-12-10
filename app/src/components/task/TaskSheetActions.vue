<script setup lang="ts">
import type { Task } from '@oriane/domain'
import { BellRing, CalendarArrowUp, Eye, RotateCcw } from 'lucide-vue-next'
import AppButton from '@/components/ui/AppButton.vue'
import { useTaskDialogs } from './taskDialogs'

/** The quick actions of the sheet: follow, follow-up done, postpone, reopen. */
const { task } = defineProps<{ task: Task }>()
const dialogs = useTaskDialogs()
</script>

<template>
  <div class="task-sheet-actions">
    <template v-if="task.status === 'done'">
      <AppButton
        variant="secondary"
        size="sm"
        :icon="RotateCcw"
        @click="dialogs.open('reopen', task.id)"
      >
        Rouvrir
      </AppButton>
    </template>
    <template v-else>
      <AppButton
        v-if="task.status === 'follow'"
        variant="secondary"
        size="sm"
        :icon="BellRing"
        @click="dialogs.open('reminder', task.id)"
      >
        Relance effectuée
      </AppButton>
      <AppButton
        v-else
        variant="secondary"
        size="sm"
        :icon="Eye"
        @click="dialogs.open('follow', task.id)"
      >
        Suivre
      </AppButton>
      <AppButton
        variant="secondary"
        size="sm"
        :icon="CalendarArrowUp"
        @click="dialogs.open('postpone', task.id)"
      >
        Reporter
      </AppButton>
    </template>
  </div>
</template>

<style scoped lang="scss">
// Its buttons join the sheet's top row, which wraps them with the checkbox and the menu.
.task-sheet-actions {
  display: contents;
}
</style>
