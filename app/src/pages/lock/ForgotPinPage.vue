<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import TextField from '@/components/ui/TextField.vue'
import { useLockStore } from '@/stores/lock'
import LockFrame from './LockFrame.vue'
import { lockMessage } from './lockMessages'
import NewPinFields from './NewPinFields.vue'
import RecoveryCodePanel from './RecoveryCodePanel.vue'
import { useNewPin } from './useNewPin'

const lock = useLockStore()
const router = useRouter()
const code = ref('')
const { pin, confirm, check, clear } = useNewPin()
const error = ref('')
const busy = ref(false)

async function submit() {
  if (busy.value) return
  error.value = check()
  if (error.value) return
  busy.value = true
  const result = await lock.resetWithRecovery(code.value, pin.value)
  busy.value = false
  error.value = lockMessage(result, 'recovery')
  if (result.ok) clear()
}

async function done() {
  lock.acknowledgeRecovery()
  await router.replace('/')
}
</script>

<template>
  <LockFrame v-if="lock.recoveryCode" title="Votre nouveau code de secours" :form="false">
    <RecoveryCodePanel :code="lock.recoveryCode" @done="done" />
  </LockFrame>
  <LockFrame v-else title="Code PIN oublié" :error="error" @submit="submit">
    <template #intro>
      <p class="forgot__intro">
        Saisissez le code de secours noté au choix du code PIN, puis un nouveau code PIN.
      </p>
    </template>
    <TextField v-model="code" label="Code de secours" autocomplete="off" required />
    <NewPinFields v-model:pin="pin" v-model:confirm="confirm" label="Nouveau code PIN" />
    <template #actions>
      <AppButton type="submit" block :loading="busy">Remplacer le code PIN</AppButton>
    </template>
    <template #links>
      <RouterLink :to="{ name: 'unlock' }">Revenir au déverrouillage</RouterLink>
    </template>
  </LockFrame>
</template>

<style scoped lang="scss">
.forgot__intro {
  margin: 0;
}
</style>
