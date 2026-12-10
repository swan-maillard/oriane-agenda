<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { computed, useId } from 'vue'
import ListTaskCard from '@/components/lists/ListTaskCard.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { useDataStore } from '@/stores/data'
import { paletteStyle } from '@/styles/palette'
import { COUNTER_META, counterLabel, type Counter } from './reviewModel'

const { counter, id, week } = defineProps<{
  counter: Counter
  id: string
  /** « Semaine du 7 au 11 décembre »: said in the heading. */
  week: string
}>()
defineEmits<{ close: [] }>()
const data = useDataStore()
const titleId = useId()

const byId = computed(() => new Map(data.tasks.map((t) => [t.id, t])))
const rows = computed(() =>
  counter.items.map((item) => ({ ...item, task: byId.value.get(item.taskId) })),
)
const title = computed(() => `${counter.count} ${counterLabel(counter.key, counter.count)}`)
</script>

<template>
  <section
    :id="id"
    class="review-list"
    :style="paletteStyle(COUNTER_META[counter.key].tone)"
    :aria-labelledby="titleId"
  >
    <header class="review-list__head">
      <h2 :id="titleId" class="review-list__title">
        {{ title }}
        <span class="review-list__week">{{ week }}</span>
      </h2>
      <IconButton :icon="X" label="Fermer le détail" @click="$emit('close')" />
    </header>
    <p v-if="rows.length === 0" class="review-list__empty">
      {{ counter.count === 0 ? 'Rien à signaler ici.' : 'Ces tâches ont été supprimées depuis.' }}
    </p>
    <ul v-else class="review-list__items">
      <li v-for="row in rows" :key="row.key">
        <ListTaskCard
          v-if="row.task && !row.task.deletedAt"
          :task="row.task"
          :note="row.note || undefined"
          :show-planned-date="counter.key !== 'completed'"
          :hide-priority="row.task.status === 'done'"
          :plain-done="row.task.status === 'done'"
        />
        <p v-else class="review-list__gone">
          <span>{{ row.title }}</span>
          <span class="review-list__note">{{ row.note || 'Tâche supprimée' }}</span>
        </p>
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.review-list {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5) var(--space-5);
  border: var(--border-thin) solid var(--tone-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
}

.review-list__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.review-list__title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--space-2);
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.review-list__week,
.review-list__empty,
.review-list__note {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-regular);
}

.review-list__empty {
  margin: 0;
}

.review-list__items {
  display: grid;
  gap: var(--density-stack-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.review-list__gone {
  display: grid;
  margin: 0;
  padding: var(--space-2) var(--space-3);
}
</style>
