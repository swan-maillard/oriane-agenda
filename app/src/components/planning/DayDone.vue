<script setup lang="ts">
import type { ISODate, Task } from '@oriane/domain'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import PlannedCard from './PlannedCard.vue'

defineProps<{ tasks: Task[]; date: ISODate; level?: 2 | 3 | 4 }>()
</script>

<template>
  <DisclosureSection title="Terminées" :count="tasks.length" :level="level ?? 3">
    <div class="day-done">
      <PlannedCard
        v-for="task in tasks"
        :key="task.id"
        :task="task"
        :place="{ date, slot: task.slot }"
        :list="[]"
      />
    </div>
  </DisclosureSection>
</template>

<style scoped lang="scss">
.day-done {
  display: grid;
  gap: var(--density-stack-gap);
  padding-block-start: var(--space-2);
}
</style>
