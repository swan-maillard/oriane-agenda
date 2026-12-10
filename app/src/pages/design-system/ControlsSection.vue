<script setup lang="ts">
import {
  ChevronsUp,
  Circle,
  Equal,
  Eye,
  Plus,
  ArrowDown,
  Trash2,
  CalendarArrowUp,
} from 'lucide-vue-next'
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import CheckboxField from '@/components/ui/CheckboxField.vue'
import ChipTag from '@/components/ui/ChipTag.vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import DateField from '@/components/ui/DateField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import DueBadge from '@/components/ui/DueBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import FilterButton from '@/components/ui/FilterButton.vue'
import IconButton from '@/components/ui/IconButton.vue'
import PopoverMenu from '@/components/ui/PopoverMenu.vue'
import PriorityMark from '@/components/ui/PriorityMark.vue'
import SearchField from '@/components/ui/SearchField.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import SelectField from '@/components/ui/SelectField.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import StatusIcon from '@/components/ui/StatusIcon.vue'
import TextArea from '@/components/ui/TextArea.vue'
import TextField from '@/components/ui/TextField.vue'
import type { DayInfo } from '@/components/ui/calendarDates'
import { useToasts } from '@/components/ui/useToasts'

const name = ref('')
const email = ref('')
const password = ref('')
const remember = ref(true)
const notes = ref('')
const category = ref('')
const date = ref<string | null>('2026-12-10')
const status = ref<'todo' | 'follow'>('todo')
const priority = ref<'urgent' | 'moderate' | 'low'>('moderate')
const dialog = ref(false)
const details = ref(false)
const { push } = useToasts()

const dayInfo = (d: string): DayInfo =>
  d === '2026-12-25'
    ? { kind: 'holiday', label: 'Noël' }
    : d >= '2026-12-21' && d <= '2026-12-24'
      ? { kind: 'leave', label: 'congés' }
      : null
</script>

<template>
  <section class="ds-section">
    <h2>Boutons</h2>
    <div class="ds-row">
      <AppButton :icon="Plus">Nouvelle tâche</AppButton>
      <AppButton variant="secondary">Reporter</AppButton>
      <AppButton variant="ghost">Annuler</AppButton>
      <AppButton variant="danger" :icon="Trash2">Mettre à la corbeille</AppButton>
      <AppButton loading>Créer la tâche</AppButton>
      <AppButton size="sm" variant="secondary">Petit</AppButton>
      <IconButton :icon="CalendarArrowUp" label="Reporter" />
      <IconButton :icon="CalendarArrowUp" label="Reporter" size="sm" />
      <PopoverMenu
        label="Plus d'actions"
        :items="[
          { id: 'a', label: 'Dupliquer' },
          { id: 'b', label: 'Mettre à la corbeille', icon: Trash2, danger: true },
        ]"
      />
      <FilterButton />
      <FilterButton active />
    </div>
  </section>

  <section class="ds-section">
    <h2>Champs</h2>
    <div class="ds-grid">
      <TextField v-model="name" label="Nom de la tâche" required hint="200 caractères au plus" />
      <TextField label="Nom de la tâche" required error="Donnez un nom à la tâche." />
      <TextField v-model="email" label="Adresse e-mail" type="email" autocomplete="email" />
      <TextField
        v-model="password"
        label="Code PIN"
        type="password"
        inputmode="numeric"
        autocomplete="off"
      />
      <SelectField
        v-model="category"
        label="Catégorie"
        :options="[
          { value: '', label: 'Aucune' },
          { value: 'scol', label: 'Scolarité' },
        ]"
      />
      <DateField v-model="date" label="Date prévue" today="2026-12-10" :day-info="dayInfo" />
      <TextArea v-model="notes" label="Description" />
      <div class="ds-stack">
        <SearchField />
        <CheckboxField v-model="remember" label="Rester connectée" />
      </div>
      <SegmentedControl
        v-model="status"
        label="Statut"
        :options="[
          { value: 'todo', label: 'À faire', icon: Circle },
          { value: 'follow', label: 'Suivi', icon: Eye },
        ]"
      />
      <SegmentedControl
        v-model="priority"
        label="Priorité"
        :options="[
          { value: 'urgent', label: 'Urgente', icon: ChevronsUp },
          { value: 'moderate', label: 'Modérée', icon: Equal },
          { value: 'low', label: 'Faible', icon: ArrowDown },
        ]"
      />
    </div>
  </section>

  <section class="ds-section">
    <h2>Repères</h2>
    <div class="ds-row">
      <ChipTag name="Scolarité" color="bleu-ciel" />
      <ChipTag name="Examens" color="lilas" />
      <StatusIcon status="todo" show-label />
      <StatusIcon status="follow" show-label />
      <StatusIcon status="done" show-label />
      <PriorityMark priority="urgent" show-label />
      <PriorityMark priority="moderate" show-label />
      <PriorityMark priority="low" show-label />
      <DueBadge kind="overdue" />
      <DueBadge kind="today" />
      <DueBadge kind="soon" date="ven. 11 déc." />
      <DueBadge kind="late-planned" date="lun. 7 déc." />
      <CounterBadge :count="3" label="3 tâches" />
    </div>
  </section>

  <section class="ds-section">
    <h2>Fenêtres, bandeau, repli</h2>
    <div class="ds-row">
      <AppButton variant="secondary" @click="dialog = true">Ouvrir une fenêtre</AppButton>
      <AppButton
        variant="secondary"
        @click="push({ message: 'Tâche terminée', onAction: () => undefined })"
      >
        Montrer le bandeau
      </AppButton>
    </div>
    <DisclosureSection v-model:open="details" title="Informations complémentaires" :count="2">
      <p>Date limite, description et sous-tâches.</p>
    </DisclosureSection>
    <EmptyState title="Aucune tâche ce jour">Profitez-en pour avancer sur vos suivis.</EmptyState>
    <SkeletonBlock />
    <DialogSheet v-model:open="dialog" title="Nouvelle tâche">
      <TextField v-model="name" label="Nom de la tâche" required />
      <DateField v-model="date" label="Date prévue" today="2026-12-10" :day-info="dayInfo" />
      <SegmentedControl
        v-model="priority"
        label="Priorité"
        :options="[
          { value: 'urgent', label: 'Urgente' },
          { value: 'moderate', label: 'Modérée' },
          { value: 'low', label: 'Faible' },
        ]"
      />
      <template #footer>
        <AppButton variant="ghost" @click="dialog = false">Annuler</AppButton>
        <AppButton @click="dialog = false">Créer la tâche</AppButton>
      </template>
    </DialogSheet>
  </section>
</template>
