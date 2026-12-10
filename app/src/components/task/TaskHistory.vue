<script setup lang="ts">
import type { TaskEvent } from '@oriane/domain'
import { computed, ref } from 'vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import { historyLines } from './taskText'

/** §4.7 the history, closed by default, newest first, one sentence per change. */
const {
  events,
  today,
  failed = false,
} = defineProps<{
  events: TaskEvent[] | null
  today: string
  failed?: boolean
}>()
const open = ref(false)
const lines = computed(() => (events ? historyLines(events, today) : []))
</script>

<template>
  <DisclosureSection
    v-model:open="open"
    title="Historique"
    :count="events ? lines.length : undefined"
  >
    <p v-if="failed" class="task-history__note">
      L'historique ne peut pas être chargé pour le moment. Rouvrez la fiche pour réessayer.
    </p>
    <p v-else-if="!events" class="task-history__note">Chargement de l'historique…</p>
    <ol v-else class="task-history">
      <li v-for="line in lines" :key="line.id" class="task-history__line">
        <span class="task-history__date">{{ line.date }}</span>
        <span>{{ line.sentence }}</span>
        <q v-if="line.comment" class="task-history__comment">{{ line.comment }}</q>
      </li>
    </ol>
  </DisclosureSection>
</template>

<style scoped lang="scss">
.task-history {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-2) 0 0;
  list-style: none;
}

.task-history__line {
  display: grid;
  gap: var(--space-1);
  overflow-wrap: break-word;
}

.task-history__date,
.task-history__note {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.task-history__comment {
  font-style: italic;
}
</style>
