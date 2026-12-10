<script setup lang="ts">
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import TextField from '@/components/ui/TextField.vue'
import type { PaletteKey } from '@/styles/palette'
import ColorSwatchPicker from './ColorSwatchPicker.vue'

const {
  name = '',
  color,
  submitLabel,
  error,
  cancellable = false,
} = defineProps<{
  name?: string
  color: PaletteKey
  submitLabel: string
  error?: string
  cancellable?: boolean
}>()
const emit = defineEmits<{ submit: [value: { name: string; color: PaletteKey }]; cancel: [] }>()

const draftName = ref(name)
const draftColor = ref<PaletteKey>(color)
</script>

<template>
  <form
    class="category-form"
    @submit.prevent="emit('submit', { name: draftName, color: draftColor })"
  >
    <TextField v-model="draftName" label="Nom de la catégorie" required :error="error" />
    <ColorSwatchPicker v-model="draftColor" label="Couleur" />
    <div class="category-form__actions">
      <AppButton type="submit">{{ submitLabel }}</AppButton>
      <AppButton v-if="cancellable" variant="ghost" @click="emit('cancel')">Annuler</AppButton>
    </div>
  </form>
</template>

<style scoped lang="scss">
.category-form {
  display: grid;
  gap: var(--space-3);
}

.category-form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
