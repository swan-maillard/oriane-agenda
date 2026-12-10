<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import { nextTick, useId, useTemplateRef } from 'vue'
import { PALETTE_KEYS, PALETTE_LABELS, paletteStyle, type PaletteKey } from '@/styles/palette'

defineProps<{ label: string }>()
const model = defineModel<PaletteKey>({ required: true })
const labelId = useId()
const group = useTemplateRef<HTMLElement>('group')

async function onKeydown(event: KeyboardEvent, index: number) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  const last = PALETTE_KEYS.length - 1
  const next = step
    ? (index + step + PALETTE_KEYS.length) % PALETTE_KEYS.length
    : event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? last
        : undefined
  if (next === undefined) return
  event.preventDefault()
  model.value = PALETTE_KEYS[next] as PaletteKey
  await nextTick()
  group.value?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus()
}
</script>

<template>
  <div class="swatch-picker">
    <p :id="labelId" class="swatch-picker__label">
      {{ label }} : <strong>{{ PALETTE_LABELS[model] }}</strong>
    </p>
    <div ref="group" class="swatch-picker__grid" role="radiogroup" :aria-labelledby="labelId">
      <button
        v-for="(key, index) in PALETTE_KEYS"
        :key="key"
        type="button"
        role="radio"
        class="swatch-picker__swatch"
        :style="paletteStyle(key)"
        :aria-checked="key === model"
        :tabindex="key === model ? 0 : -1"
        :aria-label="PALETTE_LABELS[key]"
        :title="PALETTE_LABELS[key]"
        @click="model = key"
        @keydown="onKeydown($event, index)"
      >
        <Check v-if="key === model" :size="16" :stroke-width="3" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.swatch-picker {
  display: grid;
  gap: var(--space-2);
}

.swatch-picker__label {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);

  strong {
    color: var(--color-text);
  }
}

.swatch-picker__grid {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.swatch-picker__swatch {
  display: grid;
  place-items: center;
  width: var(--control-height-sm);
  height: var(--control-height-sm);
  padding: 0;
  border: var(--border-thin) solid var(--tone-ink);
  border-radius: var(--radius-pill);
  background: var(--tone-bg);
  color: var(--tone-ink);

  &[aria-checked='true'] {
    box-shadow:
      0 0 0 var(--space-1) var(--color-background),
      0 0 0 calc(var(--space-1) + var(--border-thin)) var(--tone-ink);
  }

  @media (forced-colors: active) {
    border-color: CanvasText;
  }
}
</style>
