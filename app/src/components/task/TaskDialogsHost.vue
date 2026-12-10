<script setup lang="ts">
import { computed } from 'vue'
import { useTaskSheet } from '@/composables/useTaskSheet'
import DuplicateDialog from './DuplicateDialog.vue'
import FollowDialog from './FollowDialog.vue'
import PostponeDialog from './PostponeDialog.vue'
import QuickCreateDialog from './QuickCreateDialog.vue'
import ReopenDialog from './ReopenDialog.vue'
import TaskSheet from './TaskSheet.vue'
import { useTaskDialogs } from './taskDialogs'

/** Mounted once by App: the creation window, the detail sheet and the small action dialogs. */
const sheet = useTaskSheet()
const dialogs = useTaskDialogs()
const current = computed(() => sheet.state.current)
const defaults = computed(() => (current.value.mode === 'create' ? current.value.defaults : {}))
const editId = computed(() => (current.value.mode === 'edit' ? current.value.taskId : null))
const kind = computed(() => dialogs.state.kind)
const taskId = computed(() => dialogs.state.taskId)
</script>

<template>
  <QuickCreateDialog
    :open="current.mode === 'create'"
    :defaults="defaults"
    @close="sheet.close()"
  />
  <TaskSheet :open="current.mode === 'edit'" :task-id="editId" @close="sheet.close()" />
  <FollowDialog
    :open="kind === 'follow' || kind === 'reminder'"
    :mode="kind === 'reminder' ? 'reminder' : 'follow'"
    :task-id="taskId"
    @close="dialogs.close()"
  />
  <PostponeDialog :open="kind === 'postpone'" :task-id="taskId" @close="dialogs.close()" />
  <ReopenDialog :open="kind === 'reopen'" :task-id="taskId" @close="dialogs.close()" />
  <DuplicateDialog :open="kind === 'duplicate'" :task-id="taskId" @close="dialogs.close()" />
</template>
