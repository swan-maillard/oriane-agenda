<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import { useLockStore } from '@/stores/lock'
import LockFrame from './LockFrame.vue'
import { lockMessage } from './lockMessages'
import NewPinFields from './NewPinFields.vue'
import RecoveryCodePanel from './RecoveryCodePanel.vue'
import { useNewPin } from './useNewPin'

const lock = useLockStore()
const router = useRouter()
const { pin, confirm, check } = useNewPin()
const error = ref('')
const busy = ref(false)

async function submit() {
  if (busy.value) return
  error.value = check()
  if (error.value) return
  busy.value = true
  error.value = lockMessage(await lock.setupPin(pin.value), 'pin')
  busy.value = false
}

async function done() {
  lock.acknowledgeRecovery()
  await router.replace('/')
}
</script>

<template>
  <LockFrame v-if="lock.recoveryCode" title="Votre code de secours" :form="false">
    <RecoveryCodePanel :code="lock.recoveryCode" @done="done" />
  </LockFrame>
  <LockFrame v-else title="Choisissez un code PIN" :error="error" @submit="submit">
    <template #intro>
      <p class="setup__intro">Il protège l'ouverture de l'agenda sur cet ordinateur.</p>
    </template>
    <NewPinFields v-model:pin="pin" v-model:confirm="confirm" />
    <template #actions>
      <AppButton type="submit" block :loading="busy">Choisir ce code</AppButton>
    </template>
  </LockFrame>
</template>

<style scoped lang="scss">
.setup__intro {
  margin: 0;
}
</style>
