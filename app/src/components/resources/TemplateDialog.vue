<script setup lang="ts">
import type { MessageTemplate } from '@oriane/domain'
import { computed, ref, watch } from 'vue'
import { useTemplateActions } from '@/composables/useEntityActions'
import AppButton from '@/components/ui/AppButton.vue'
import CheckboxField from '@/components/ui/CheckboxField.vue'
import DialogSheet from '@/components/ui/DialogSheet.vue'
import SelectField from '@/components/ui/SelectField.vue'
import TextArea from '@/components/ui/TextArea.vue'
import TextField from '@/components/ui/TextField.vue'
import { useDataStore } from '@/stores/data'
import { validateTemplate, type Errors } from './validation'

const { template } = defineProps<{ template: MessageTemplate | null }>()
const open = defineModel<boolean>('open', { default: false })

const data = useDataStore()
const actions = useTemplateActions()
const title = ref('')
const subject = ref('')
const body = ref('')
const categoryId = ref('')
const favorite = ref(false)
const errors = ref<Errors>({})

const categoryOptions = computed(() => [
  { value: '', label: 'Aucune' },
  ...data.categories.map((c) => ({ value: c.id, label: c.name })),
])

watch(open, (isOpen) => {
  if (!isOpen) return
  title.value = template?.title ?? ''
  subject.value = template?.subject ?? ''
  body.value = template?.body ?? ''
  categoryId.value = template?.categoryId ?? ''
  favorite.value = template?.favorite ?? false
  errors.value = {}
})

function save() {
  errors.value = validateTemplate({ title: title.value, body: body.value })
  if (Object.keys(errors.value).length > 0) return
  actions.upsert({
    ...(template ? { id: template.id, position: template.position } : {}),
    title: title.value.trim(),
    subject: subject.value.trim(),
    body: body.value,
    categoryId: categoryId.value || null,
    favorite: favorite.value,
  })
  open.value = false
}
</script>

<template>
  <DialogSheet v-model:open="open" :title="template ? 'Modifier le message' : 'Nouveau message'">
    <form class="form" novalidate @submit.prevent="save">
      <TextField v-model="title" label="Titre" required :error="errors.title" />
      <TextField v-model="subject" label="Objet du courriel (facultatif)" />
      <TextArea v-model="body" label="Message" required :rows="8" :error="errors.body" />
      <SelectField
        v-model="categoryId"
        label="Catégorie (facultative)"
        :options="categoryOptions"
      />
      <CheckboxField v-model="favorite" label="Épingler en favori" />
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
