<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import { useId } from 'vue'

const { label = 'Rechercher', placeholder = 'Rechercher' } = defineProps<{
  label?: string
  placeholder?: string
}>()
const model = defineModel<string>({ default: '' })
const id = useId()
</script>

<template>
  <div class="search-field" role="search">
    <label :for="id" class="visually-hidden">{{ label }}</label>
    <Search class="search-field__icon" :size="18" aria-hidden="true" />
    <input
      :id="id"
      v-model="model"
      type="search"
      class="search-field__input"
      :placeholder="placeholder"
      autocomplete="off"
    />
  </div>
</template>

<style scoped lang="scss">
.search-field {
  position: relative;
  min-width: 0;
}

.search-field__icon {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: var(--space-3);
  translate: 0 -50%;
  color: var(--color-text-muted);
  pointer-events: none;
}

.search-field__input {
  width: 100%;
  min-height: var(--control-height);
  padding: 0 var(--space-3) 0 var(--space-10);
  border: var(--border-thin) solid var(--color-border-control);
  border-radius: var(--radius-pill);
  background: var(--color-surface-raised);

  &::placeholder {
    color: var(--color-text-muted);
  }

  &:hover {
    border-color: var(--ink-primary);
  }
}
</style>
