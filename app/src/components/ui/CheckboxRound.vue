<script setup lang="ts">
import { Check } from 'lucide-vue-next'

const { label } = defineProps<{
  /** Full accessible name, e.g. « Terminer : Appeler le service ». */
  label: string
}>()
const model = defineModel<boolean>({ default: false })
</script>

<template>
  <span class="checkbox-round">
    <input v-model="model" type="checkbox" class="checkbox-round__input" :aria-label="label" />
    <Check class="checkbox-round__tick" :size="14" :stroke-width="3" aria-hidden="true" />
  </span>
</template>

<style scoped lang="scss">
.checkbox-round {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  width: var(--checkbox-size);
  height: var(--checkbox-size);
}

.checkbox-round__input {
  appearance: none;
  position: absolute;
  inset: 0;
  margin: 0;
  border: 1.5px solid var(--tone-ink, var(--color-border-control));
  border-radius: var(--radius-pill);
  background: var(--color-surface-raised);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-out);

  // Hit area of 38 px, invisible.
  &::before {
    content: '';
    position: absolute;
    inset: -8px;
    border-radius: var(--radius-pill);
  }

  &:checked {
    background: var(--tone-ink, var(--ink-primary));
  }
}

.checkbox-round__tick {
  position: relative;
  color: var(--color-surface-raised);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--duration-fast) var(--ease-out);

  .checkbox-round__input:checked + & {
    opacity: 1;
  }
}

@media (hover: hover) {
  .checkbox-round__input:not(:checked):hover + .checkbox-round__tick {
    color: var(--tone-ink, var(--ink-primary));
    opacity: 0.6;
  }
}

@media (forced-colors: active) {
  .checkbox-round__input {
    appearance: auto;
  }

  .checkbox-round__tick {
    display: none;
  }
}
</style>
