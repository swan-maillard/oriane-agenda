<script setup lang="ts">
import { computed, ref } from 'vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import CheckboxField from '@/components/ui/CheckboxField.vue'
import SelectField from '@/components/ui/SelectField.vue'
import { useToasts } from '@/components/ui/useToasts'
import { useSettingsActions } from '@/composables/useEntityActions'
import { useDataStore } from '@/stores/data'
import AbsencesEditor from './AbsencesEditor.vue'
import HolidaysEditor from './HolidaysEditor.vue'
import RecurrencesEditor from './RecurrencesEditor.vue'
import { toggleWorkday, WEEKDAYS } from './settingsModel'

const data = useDataStore()
const settings = useSettingsActions()
const toasts = useToasts()
const holidaysOpen = ref(false)

const hour = computed({
  get: () => String(data.settings.fridayReviewHour),
  set: (value) => settings.set({ fridayReviewHour: Number(value) }),
})
const hours = Array.from({ length: 9 }, (_, i) => ({ value: String(i + 12), label: `${i + 12} h` }))

function setDay(day: number, on: boolean) {
  const next = toggleWorkday(data.settings.workdays, day, on)
  if (next) settings.set({ workdays: next })
  else toasts.push({ message: 'Gardez au moins un jour travaillé.', actionLabel: 'Fermer' })
}
</script>

<template>
  <div class="work">
    <fieldset class="work__days">
      <legend>Jours travaillés</legend>
      <CheckboxField
        v-for="d in WEEKDAYS"
        :key="d.day"
        :model-value="data.settings.workdays.includes(d.day)"
        :label="d.label"
        @update:model-value="setDay(d.day, $event)"
      />
    </fieldset>
    <DisclosureSection v-model:open="holidaysOpen" title="Jours fériés" :level="3">
      <HolidaysEditor />
    </DisclosureSection>
    <h3 class="work__sub">Congés et absences</h3>
    <AbsencesEditor />
    <h3 class="work__sub">Répétitions</h3>
    <RecurrencesEditor />
    <SelectField
      v-model="hour"
      label="Bilan du vendredi : à partir de"
      hint="Le lien discret vers le bilan apparaît sur le planning à cette heure."
      :options="hours"
    />
  </div>
</template>

<style scoped lang="scss">
.work {
  display: grid;
  gap: var(--space-5);
  justify-items: start;
}

.work__days {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  border: 0;

  legend {
    margin-bottom: var(--space-2);
    padding: 0;
    font-weight: var(--font-weight-medium);
  }
}

.work__sub {
  margin: 0;
  font-size: var(--font-size-md);
}
</style>
