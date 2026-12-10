<script setup lang="ts" generic="T extends string">
import { nextTick, useId, useTemplateRef, type Component } from 'vue'

const {
  label,
  options,
  hideLabel = false,
} = defineProps<{
  label: string
  options: { value: T; label: string; icon?: Component }[]
  hideLabel?: boolean
}>()

const model = defineModel<T>({ required: true })
const labelId = useId()
const group = useTemplateRef<HTMLElement>('group')

async function onKeydown(event: KeyboardEvent, index: number) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  let next: number | undefined
  if (step) next = (index + step + options.length) % options.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = options.length - 1
  if (next === undefined) return
  event.preventDefault()
  const option = options[next]
  if (!option) return
  model.value = option.value
  await nextTick()
  group.value?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus()
}
</script>

<template>
  <div class="segmented-control">
    <p :id="labelId" class="segmented-control__label" :class="{ 'visually-hidden': hideLabel }">
      {{ label }}
    </p>
    <div ref="group" class="segmented-control__group" role="radiogroup" :aria-labelledby="labelId">
      <button
        v-for="(option, index) in options"
        :key="option.value"
        type="button"
        role="radio"
        class="segmented-control__option"
        :aria-checked="option.value === model"
        :tabindex="option.value === model ? 0 : -1"
        @click="model = option.value"
        @keydown="onKeydown($event, index)"
      >
        <component :is="option.icon" v-if="option.icon" :size="16" aria-hidden="true" />
        {{ option.label }}
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.segmented-control {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.segmented-control__label {
  font-weight: var(--font-weight-medium);
}

.segmented-control__group {
  display: flex;
  gap: var(--space-1);
  padding: var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--color-pressed);
  width: fit-content;
  max-width: 100%;
  // Never wraps: past its width the track scrolls sideways, without a visible bar.
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}

.segmented-control__option {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: var(--border-thin) solid transparent;
  border-radius: var(--radius-pill);
  background: transparent;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
  flex: none;

  @media (max-width: bp.$sheet) {
    padding: 0 var(--space-2);
  }

  @media (max-width: bp.$phone-narrow) {
    padding: 0 var(--space-1);
  }

  &:hover {
    background: var(--color-hover);
  }

  &[aria-checked='true'] {
    border-color: var(--line-rose-bonbon);
    background: var(--color-surface-raised);
    box-shadow: var(--shadow-card);
    font-weight: var(--font-weight-bold);
  }
}

@media (forced-colors: active) {
  .segmented-control__option[aria-checked='true'] {
    border: 2px solid Highlight;
  }
}
</style>
