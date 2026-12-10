<script setup lang="ts">
/** Label, hint and error around one control; the slot receives the ids to link. */
const {
  id,
  label,
  hint,
  error,
  required = false,
  hideLabel = false,
} = defineProps<{
  id: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  hideLabel?: boolean
}>()

const hintId = `${id}-hint`
const errorId = `${id}-error`
</script>

<template>
  <div class="field-frame" :class="{ 'field-frame--error': error }">
    <label :for="id" class="field-frame__label" :class="{ 'visually-hidden': hideLabel }">
      {{ label }}<span v-if="required" class="field-frame__required"> (obligatoire)</span>
    </label>
    <p v-if="hint" :id="hintId" class="field-frame__hint">{{ hint }}</p>
    <slot
      :described-by="
        [hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined
      "
      :invalid="error ? true : undefined"
    />
    <p v-if="error" :id="errorId" class="field-frame__error">{{ error }}</p>
  </div>
</template>

<style scoped lang="scss">
.field-frame {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.field-frame__label {
  font-weight: var(--font-weight-medium);
}

.field-frame__required,
.field-frame__hint {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-regular);
}

.field-frame__error {
  color: var(--color-text);
  font-size: var(--font-size-sm);
  padding-inline-start: var(--space-3);
  border-inline-start: 3px solid var(--color-danger-ink);
}
</style>

<style lang="scss">
// Shared look of every text-like control (input, textarea, select, date button).
.field-control {
  width: 100%;
  min-height: var(--control-height);
  padding: var(--space-2) var(--space-3);
  border: var(--border-thin) solid var(--color-border-control);
  border-radius: var(--radius-md);
  background: var(--color-surface-raised);
  color: var(--color-text);
  transition: border-color var(--duration-fast) var(--ease-out);

  &::placeholder {
    color: var(--color-text-muted);
  }

  &:hover {
    border-color: var(--ink-primary);
  }

  &[aria-invalid='true'] {
    border-color: var(--color-danger-ink);
    border-width: 2px;
  }
}
</style>
