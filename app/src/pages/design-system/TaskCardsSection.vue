<script setup lang="ts">
import { ref } from 'vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import TaskCard from '@/components/ui/TaskCard.vue'
import {
  colorKeyFor,
  type ColorMode,
  type PaletteKey,
  type TaskPriority,
  type TaskStatus,
} from '@/styles/palette'

type Sample = {
  title: string
  status: TaskStatus
  priority: TaskPriority
  categoryName?: string
  categoryColor?: PaletteKey
  dueState?: 'overdue' | 'today' | 'soon'
  dueLabel?: string
  carriedFrom?: string
}

const DAYS: [string, Sample[]][] = [
  [
    'Lundi 7',
    [
      {
        title: 'Relancer les enseignants pour les notes du semestre',
        status: 'follow',
        priority: 'urgent',
        categoryName: 'Examens',
        categoryColor: 'lilas',
      },
      {
        title: 'Appeler Mme Martin',
        status: 'todo',
        priority: 'moderate',
        categoryName: 'Scolarité',
        categoryColor: 'bleu-ciel',
      },
    ],
  ],
  [
    'Mardi 8',
    [
      {
        title: 'Préparer le jury de diplôme',
        status: 'todo',
        priority: 'urgent',
        categoryName: 'Examens',
        categoryColor: 'lilas',
        dueState: 'overdue',
      },
      {
        title: 'Mettre à jour le tableau des inscriptions',
        status: 'done',
        priority: 'low',
        categoryName: 'Scolarité',
        categoryColor: 'bleu-ciel',
      },
    ],
  ],
  [
    'Mercredi 9',
    [
      {
        title: 'Répondre aux étudiants en échange',
        status: 'todo',
        priority: 'moderate',
        categoryName: 'International',
        categoryColor: 'vert-menthe',
        carriedFrom: 'lundi',
      },
    ],
  ],
  [
    'Jeudi 10',
    [
      {
        title: 'Envoyer les convocations',
        status: 'todo',
        priority: 'urgent',
        categoryName: 'Examens',
        categoryColor: 'lilas',
        dueState: 'today',
      },
      {
        title: 'Commander les fournitures',
        status: 'todo',
        priority: 'low',
        categoryName: 'Logistique',
        categoryColor: 'orange-abricot',
        dueState: 'soon',
        dueLabel: 'ven. 11 déc.',
      },
      { title: 'Point avec la direction', status: 'follow', priority: 'moderate' },
    ],
  ],
  [
    'Vendredi 11',
    [
      {
        title: 'Bilan de la semaine',
        status: 'todo',
        priority: 'moderate',
        categoryName: 'Logistique',
        categoryColor: 'orange-abricot',
      },
    ],
  ],
]

const mode = ref<ColorMode>('category')
const density = ref<'normal' | 'compact'>('normal')
const MODES: { value: ColorMode; label: string }[] = [
  { value: 'category', label: 'Catégorie' },
  { value: 'priority', label: 'Priorité' },
  { value: 'status', label: 'Statut' },
]
</script>

<template>
  <section class="ds-section">
    <h2>Cases de tâches</h2>
    <div class="ds-row">
      <SegmentedControl v-model="mode" label="Couleur par" :options="MODES" />
      <SegmentedControl
        v-model="density"
        label="Densité"
        :options="[
          { value: 'normal', label: 'Normale' },
          { value: 'compact', label: 'Compacte' },
        ]"
      />
    </div>
    <div class="week" :class="{ 'density-compact': density === 'compact' }">
      <div v-for="[day, tasks] in DAYS" :key="day" class="week__day">
        <h3 class="week__title">{{ day }}</h3>
        <TaskCard
          v-for="task in tasks"
          :key="task.title"
          v-bind="task"
          :color-key="colorKeyFor(mode, task)"
          :show-category="mode !== 'category'"
          draggable
        />
      </div>
    </div>
  </section>

  <section class="ds-section">
    <h2>Les trois modes de coloration</h2>
    <div class="modes">
      <div v-for="m in MODES" :key="m.value" class="week__day">
        <h3 class="week__title">{{ m.label }}</h3>
        <TaskCard
          v-for="task in DAYS.flatMap(([, t]) => t).slice(0, 5)"
          :key="task.title"
          v-bind="task"
          :color-key="colorKeyFor(m.value, task)"
          :show-category="m.value !== 'category'"
        />
      </div>
    </div>
  </section>

  <section class="ds-section">
    <h2>Dans une liste qui dit déjà l'information</h2>
    <div class="modes">
      <TaskCard
        title="Attente convention Dupont"
        status="follow"
        priority="moderate"
        color-key="lilas"
        category-name="Stages"
        category-color="lilas"
        carried-from="jeudi"
        hide-follow-chip
      />
      <TaskCard
        title="Classer les PV"
        status="done"
        priority="urgent"
        color-key="neutre"
        completed-label="Terminée à 11 h 00"
        hide-priority
        plain-done
      />
    </div>
  </section>
</template>

<style scoped lang="scss">
.week,
.modes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: var(--space-4);
}

.modes {
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
}

.week__day {
  display: flex;
  flex-direction: column;
  gap: var(--density-stack-gap);
  min-width: 0;
}

.week__title {
  margin-bottom: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
