<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import TextField from '@/components/ui/TextField.vue'
import { safeRedirect } from '@/router/redirect'
import { useLockStore } from '@/stores/lock'
import LockFrame from './LockFrame.vue'
import { lockMessage } from './lockMessages'

const lock = useLockStore()
const router = useRouter()
const route = useRoute()
const pin = ref('')
const error = ref('')
const busy = ref(false)

async function submit() {
  if (busy.value) return
  busy.value = true
  const result = await lock.unlock(pin.value.trim())
  busy.value = false
  error.value = lockMessage(result, 'pin')
  pin.value = ''
  if (result.ok) await router.replace(safeRedirect(route.query.redirect))
}
</script>

<template>
  <LockFrame title="Agenda verrouillé" :error="error" @submit="submit">
    <TextField
      v-model="pin"
      label="Code PIN"
      type="password"
      inputmode="numeric"
      autocomplete="off"
      required
    />
    <template #actions>
      <AppButton type="submit" block :loading="busy">Déverrouiller</AppButton>
    </template>
    <template #links>
      <RouterLink :to="{ name: 'forgot-pin' }">Code PIN oublié ?</RouterLink>
    </template>
  </LockFrame>
</template>
