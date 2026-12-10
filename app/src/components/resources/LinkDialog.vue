<script setup lang="ts">
import type { ResourceLink } from '@oriane/domain'
import { computed, ref, watch } from 'vue'
import { useResourceActions } from '@/composables/useEntityActions'
import AppButton from '@/components/ui/AppButton.vue'
import CheckboxField from '@/components/ui/CheckboxField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import SelectField from '@/components/ui/SelectField.vue'
import TextArea from '@/components/ui/TextArea.vue'
import TextField from '@/components/ui/TextField.vue'
import { useDataStore } from '@/stores/data'
import { normalizeUrl, validateLink, type Errors } from './validation'

const { link } = defineProps<{ link: ResourceLink | null }>()
const open = defineModel<boolean>('open', { default: false })

const data = useDataStore()
const actions = useResourceActions()
const name = ref('')
const url = ref('')
const description = ref('')
const categoryId = ref('')
const favorite = ref(false)
const errors = ref<Errors>({})

const categoryOptions = computed(() => [
  { value: '', label: 'Aucune' },
  ...data.categories.map((c) => ({ value: c.id, label: c.name })),
])

watch(open, (isOpen) => {
  if (!isOpen) return
  name.value = link?.name ?? ''
  url.value = link?.url ?? ''
  description.value = link?.description ?? ''
  categoryId.value = link?.categoryId ?? ''
  favorite.value = link?.favorite ?? false
  errors.value = {}
})

function save() {
  errors.value = validateLink({ name: name.value, url: url.value })
  if (Object.keys(errors.value).length > 0) return
  actions.upsert({
    ...(link ? { id: link.id, position: link.position } : {}),
    name: name.value.trim(),
    url: normalizeUrl(url.value) ?? url.value,
    description: description.value.trim(),
    categoryId: categoryId.value || null,
    favorite: favorite.value,
  })
  open.value = false
}
</script>

<template>
  <DialogSheet v-model:open="open" :title="link ? 'Modifier le lien' : 'Nouveau lien'">
    <form class="form" novalidate @submit.prevent="save">
      <TextField v-model="name" label="Nom" required :error="errors.name" />
      <TextField
        v-model="url"
        label="Adresse"
        type="url"
        required
        placeholder="https://"
        :error="errors.url"
      />
      <TextArea v-model="description" label="Description (facultative)" :rows="2" />
      <SelectField
        v-model="categoryId"
        label="Catégorie (facultative)"
        :options="categoryOptions"
      />
      <CheckboxField v-model="favorite" label="Épingler en favori" />
      <button type="submit" class="visually-hidden" tabindex="-1">Enregistrer</button>
    </form>
    <template #footer>
      <AppButton variant="secondary" @click="open = false">Annuler</AppButton>
      <AppButton @click="save">Enregistrer</AppButton>
    </template>
  </DialogSheet>
</template>

<style scoped lang="scss">
.form {
  display: grid;
  gap: var(--space-4);
}
</style>
