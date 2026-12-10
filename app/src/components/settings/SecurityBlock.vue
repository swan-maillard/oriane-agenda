<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import SelectField from '@/components/ui/SelectField.vue'
import TextField from '@/components/ui/TextField.vue'
import { useToasts } from '@/components/ui/useToasts'
import { useSettingsActions } from '@/composables/useEntityActions'
import { lockMessage } from '@/pages/lock/lockMessages'
import NewPinFields from '@/pages/lock/NewPinFields.vue'
import { useNewPin } from '@/pages/lock/useNewPin'
import { useDataStore } from '@/stores/data'
import { useLockStore } from '@/stores/lock'

const data = useDataStore()
const lock = useLockStore()
const settings = useSettingsActions()
const toasts = useToasts()

const delays = [5, 10, 15, 30, 60]
const delayOptions = [
  ...delays.map((m) => ({ value: String(m), label: m === 60 ? '1 heure' : `${m} minutes` })),
  { value: '0', label: 'Jamais' },
]
const delay = computed({
  get: () => String(data.settings.autoLockMinutes),
  set: (value) => settings.set({ autoLockMinutes: Number(value) }),
})

const current = ref('')
const { pin, confirm, check, clear } = useNewPin()
const error = ref('')
const busy = ref(false)

async function changePin() {
  if (busy.value) return
  error.value = check()
  if (error.value) return
  busy.value = true
  const result = await lock.changePin(current.value.trim(), pin.value)
  busy.value = false
  error.value = lockMessage(result, 'pin')
  if (!result.ok) return
  current.value = ''
  clear()
  toasts.push({ message: 'Code PIN modifié', actionLabel: 'Fermer' })
}
</script>

<template>
  <div class="security">
    <SelectField
      v-model="delay"
      label="Verrouiller après une inactivité de"
      hint="L'agenda demande le code PIN après ce délai sans utilisation."
      :options="delayOptions"
    />
    <form class="security__pin" @submit.prevent="changePin">
      <h3 class="security__sub">Changer le code PIN</h3>
      <TextField
        v-model="current"
        label="Code PIN actuel"
        type="password"
        inputmode="numeric"
        autocomplete="off"
        required
      />
      <NewPinFields v-model:pin="pin" v-model:confirm="confirm" label="Nouveau code PIN" />
      <p v-if="error" class="security__error" role="alert">{{ error }}</p>
      <AppButton type="submit" variant="secondary" :loading="busy">Changer le code PIN</AppButton>
    </form>
  </div>
</template>

<style scoped lang="scss">
.security {
  display: grid;
  gap: var(--space-5);
  justify-items: start;
}

.security__pin {
  display: grid;
  gap: var(--space-3);
  justify-items: start;
  width: min(100%, 22rem);

  > :deep(*) {
    width: 100%;
  }

  > button {
    width: auto;
  }
}

.security__sub {
  margin: 0;
  font-size: var(--font-size-md);
}

.security__error {
  margin: 0;
  padding: var(--space-3);
  border: var(--border-thin) solid var(--color-danger-line);
  border-radius: var(--radius-md);
  background: var(--color-danger-soft);
}
</style>
