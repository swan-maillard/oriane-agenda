<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import { useId } from 'vue'

const { label, hint } = defineProps<{ label: string; hint?: string }>()
const model = defineModel<boolean>({ default: false })
const id = useId()
</script>

<template>
  <div class="checkbox-field">
    <span class="checkbox-field__box">
      <input
        :id="id"
        v-model="model"
        type="checkbox"
        class="checkbox-field__input"
        :aria-describedby="hint ? `${id}-hint` : undefined"
      />
      <Check class="checkbox-field__tick" :size="14" :stroke-width="3" aria-hidden="true" />
    </span>
    <label :for="id" class="checkbox-field__label">{{ label }}</label>
    <p v-if="hint" :id="`${id}-hint`" class="checkbox-field__hint">{{ hint }}</p>
  </div>
</template>

<style scoped lang="scss">
.checkbox-field {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: var(--space-2);
}

.checkbox-field__box {
  position: relative;
  display: grid;
  place-items: center;
  width: 1.25rem;
  height: 1.25rem;
}

.checkbox-field__input {
  appearance: none;
  position: absolute;
  inset: 0;
  margin: 0;
  border: var(--border-thin) solid var(--color-border-control);
  border-radius: var(--radius-sm);
  background: var(--color-surface-raised);
  cursor: pointer;

  &:checked {
    border-color: var(--ink-primary);
    background: var(--color-primary);
  }

  // Hit area extended to 32 px, invisibly.
  &::before {
    content: '';
    position: absolute;
    inset: -6px;
  }
}

.checkbox-field__tick {
  position: relative;
  color: var(--color-text);
  opacity: 0;
  pointer-events: none;

  .checkbox-field__input:checked + & {
    opacity: 1;
  }
}

.checkbox-field__label {
  cursor: pointer;
}

.checkbox-field__hint {
  grid-column: 2;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

@media (forced-colors: active) {
  .checkbox-field__input {
    appearance: auto;
  }

  .checkbox-field__tick {
    display: none;
  }
}
</style>
