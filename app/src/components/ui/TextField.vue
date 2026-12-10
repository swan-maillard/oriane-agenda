<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'
import { computed, ref, useId } from 'vue'
import FieldFrame from './FieldFrame.vue'
import IconButton from './IconButton.vue'

const {
  label,
  type = 'text',
  autocomplete,
  hint,
  error,
  required = false,
  hideLabel = false,
  placeholder,
  inputmode,
} = defineProps<{
  label: string
  type?: 'text' | 'email' | 'password' | 'url' | 'tel'
  autocomplete?: string
  hint?: string
  error?: string
  required?: boolean
  hideLabel?: boolean
  placeholder?: string
  /** `numeric` for a PIN: the number pad on a touch screen. */
  inputmode?: 'text' | 'numeric'
}>()

const model = defineModel<string>({ default: '' })
const id = useId()
const revealed = ref(false)
const inputType = computed(() => (type === 'password' && revealed.value ? 'text' : type))
</script>

<template>
  <FieldFrame
    :id="id"
    v-slot="{ describedBy, invalid }"
    :label="label"
    :hint="hint"
    :error="error"
    :required="required"
    :hide-label="hideLabel"
  >
    <div class="text-field">
      <input
        :id="id"
        v-model="model"
        class="field-control"
        :class="{ 'text-field__input--toggle': type === 'password' }"
        :type="inputType"
        :autocomplete="autocomplete"
        :placeholder="placeholder"
        :inputmode="inputmode"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        :aria-required="required || undefined"
      />
      <IconButton
        v-if="type === 'password'"
        class="text-field__toggle"
        size="sm"
        tooltip="none"
        :icon="revealed ? EyeOff : Eye"
        :label="revealed ? 'Masquer la saisie' : 'Afficher la saisie'"
        :pressed="revealed"
        @click="revealed = !revealed"
      />
    </div>
  </FieldFrame>
</template>

<style scoped lang="scss">
.text-field {
  position: relative;
}

.text-field__input--toggle {
  padding-inline-end: var(--space-10);
}

.text-field__toggle {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-end: var(--space-2);
  translate: 0 -50%;
}
</style>
