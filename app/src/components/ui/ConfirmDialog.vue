<script setup lang="ts">
import AppButton from './AppButton.vue'
import DialogSheet from './DialogSheet.vue'

const {
  title,
  confirmLabel,
  danger = true,
} = defineProps<{
  title: string
  confirmLabel: string
  danger?: boolean
}>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ confirm: [] }>()

function confirm() {
  open.value = false
  emit('confirm')
}
</script>

<template>
  <DialogSheet v-model:open="open" :title="title" size="sm">
    <slot />
    <template #footer>
      <AppButton variant="secondary" @click="open = false">Annuler</AppButton>
      <AppButton :variant="danger ? 'danger' : 'primary'" @click="confirm">{{
        confirmLabel
      }}</AppButton>
    </template>
  </DialogSheet>
</template>
