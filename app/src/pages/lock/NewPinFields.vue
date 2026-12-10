<script setup lang="ts">
import TextField from '@/components/ui/TextField.vue'

const { label = 'Code PIN' } = defineProps<{ label?: string }>()
const pin = defineModel<string>('pin', { default: '' })
const confirm = defineModel<string>('confirm', { default: '' })
</script>

<template>
  <TextField
    v-model="pin"
    :label="label"
    type="password"
    inputmode="numeric"
    autocomplete="off"
    hint="De 4 à 8 chiffres"
    required
  />
  <TextField
    v-model="confirm"
    :label="`Confirmez le ${label.charAt(0).toLowerCase()}${label.slice(1)}`"
    type="password"
    inputmode="numeric"
    autocomplete="off"
    required
  />
</template>
