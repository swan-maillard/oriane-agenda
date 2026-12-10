<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import { nextTick, useId, useTemplateRef } from 'vue'
import { paletteStyle, type PaletteKey } from '@/styles/palette'

/** The category as a row of colour chips, one click each; « Aucune » first (§3.3, §11.3). */
const { options } = defineProps<{
  options: { value: string; label: string; color: PaletteKey | null }[]
}>()
const model = defineModel<string>({ required: true })
const labelId = useId()
const group = useTemplateRef<HTMLElement>('group')

async function onKeydown(event: KeyboardEvent, index: number) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  let next: number | undefined
  if (step) next = (index + step + options.length) % options.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = options.length - 1
  const option = next === undefined ? undefined : options[next]
  if (next === undefined || !option) return
  event.preventDefault()
  model.value = option.value
  await nextTick()
  group.value?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus()
}
</script>

<template>
  <div class="category-chips">
    <p :id="labelId" class="category-chips__label">Catégorie</p>
    <div ref="group" class="category-chips__group" role="radiogroup" :aria-labelledby="labelId">
      <button
        v-for="(option, index) in options"
        :key="option.value"
        type="button"
        role="radio"
        class="category-chips__chip"
        :class="{ 'category-chips__chip--none': !option.color }"
        :style="option.color ? paletteStyle(option.color) : undefined"
        :aria-checked="option.value === model"
        :tabindex="option.value === model ? 0 : -1"
        @click="model = option.value"
        @keydown="onKeydown($event, index)"
      >
        <Check
          v-if="option.value === model"
          class="category-chips__mark"
          :size="14"
          :stroke-width="3"
          aria-hidden="true"
        />
        <span v-else class="category-chips__dot" aria-hidden="true" />
        {{ option.label }}
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.category-chips {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.category-chips__label {
  font-weight: var(--font-weight-medium);
}

.category-chips__group {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.category-chips__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: var(--border-thin) solid var(--tone-line, var(--color-hairline));
  border-radius: var(--radius-pill);
  background: var(--color-surface-raised);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;

  &:hover {
    background: var(--tone-bg, var(--color-hover));
  }

  &[aria-checked='true'] {
    border-color: var(--tone-ink, var(--color-border-control));
    background: var(--tone-bg, var(--color-pressed));
    font-weight: var(--font-weight-bold);
  }
}

.category-chips__dot {
  flex: none;
  width: 0.625rem;
  height: 0.625rem;
  border-radius: var(--radius-pill);
  background: var(--tone-ink);

  .category-chips__chip--none & {
    border: var(--border-thin) dashed var(--color-border-control);
    background: transparent;
  }
}

.category-chips__mark {
  flex: none;
  color: var(--tone-ink, var(--color-text));
}

@media (forced-colors: active) {
  .category-chips__chip[aria-checked='true'] {
    border: 2px solid Highlight;
  }
}
</style>
