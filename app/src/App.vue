<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import { useLockStore } from '@/stores/lock'
import { useAppearance } from '@/composables/useAppearance'
import AppShell from '@/components/shell/AppShell.vue'
import TaskDialogsHost from '@/components/task/TaskDialogsHost.vue'
import TooltipLayer from '@/components/ui/TooltipLayer.vue'

useAppearance()
const route = useRoute()
const lock = useLockStore()
</script>

<template>
  <!-- Nothing of the data is mounted while locked: the shell waits for the unlock. -->
  <RouterView v-if="route.meta.lock" />
  <template v-else-if="lock.status === 'unlocked'">
    <AppShell>
      <RouterView />
    </AppShell>
    <TaskDialogsHost />
  </template>
  <TooltipLayer />
</template>
