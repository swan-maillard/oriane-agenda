<script setup lang="ts">
import type { Settings } from '@oriane/domain'
import { computed } from 'vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import TaskCard from '@/components/ui/TaskCard.vue'
import { useSettingsActions } from '@/composables/useEntityActions'
import { useDataStore } from '@/stores/data'
import { colorKeyFor, type TaskPriority, type TaskStatus } from '@/styles/palette'

const data = useDataStore()
const settings = useSettingsActions()

function model<K extends 'colorMode' | 'density' | 'startView'>(key: K) {
  return computed<Settings[K]>({
    get: () => data.settings[key],
    set: (value) => settings.set({ [key]: value }),
  })
}
const colorMode = model('colorMode')
const density = model('density')
const startView = model('startView')

const SAMPLES: {
  title: string
  status: TaskStatus
  priority: TaskPriority
  categoryColor: 'bleu-ciel' | 'vert-pomme' | 'lilas'
}[] = [
  {
    title: 'Envoyer les convocations',
    status: 'todo',
    priority: 'urgent',
    categoryColor: 'bleu-ciel',
  },
  {
    title: 'Relancer les enseignants',
    status: 'follow',
    priority: 'moderate',
    categoryColor: 'lilas',
  },
  { title: 'Archiver les dossiers', status: 'done', priority: 'low', categoryColor: 'vert-pomme' },
]
</script>

<template>
  <div class="appearance">
    <SegmentedControl
      v-model="colorMode"
      label="Couleur des tâches"
      :options="[
        { value: 'category', label: 'Catégorie' },
        { value: 'priority', label: 'Priorité' },
        { value: 'status', label: 'Statut' },
      ]"
    />
    <ul class="appearance__preview" inert aria-hidden="true">
      <li v-for="s in SAMPLES" :key="s.title">
        <TaskCard
          :title="s.title"
          :status="s.status"
          :priority="s.priority"
          :color-key="colorKeyFor(colorMode, s)"
          :show-category="false"
        />
      </li>
    </ul>
    <SegmentedControl
      v-model="density"
      label="Densité"
      :options="[
        { value: 'normal', label: 'Normale' },
        { value: 'compact', label: 'Compacte' },
      ]"
    />
    <SegmentedControl
      v-model="startView"
      label="Vue à l'ouverture"
      :options="[
        { value: 'week', label: 'Semaine' },
        { value: 'day', label: 'Jour' },
        { value: 'vertical', label: 'Verticale' },
        { value: 'month', label: 'Mois' },
      ]"
    />
  </div>
</template>

<style scoped lang="scss">
.appearance {
  display: grid;
  gap: var(--space-4);
  justify-items: start;
}

.appearance__preview {
  display: grid;
  gap: var(--space-2);
  width: min(100%, 26rem);
  margin: 0;
  padding: 0;
  list-style: none;
}

// Wide: the choices on the left, the preview beside them.
@media (min-width: 1100px) {
  .appearance {
    grid-template-columns: max-content minmax(0, 26rem);
    justify-content: start;
    column-gap: var(--space-10);
    align-items: start;
  }

  .appearance > :not(.appearance__preview) {
    grid-column: 1;
  }

  .appearance__preview {
    grid-row: 1 / span 3;
    grid-column: 2;
  }
}
</style>
