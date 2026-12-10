<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import type { Toast } from './useToasts'

const { toast } = defineProps<{ toast: Toast }>()
const emit = defineEmits<{ dismiss: [] }>()

// Countdown that pauses while hovered or focused.
let remaining = toast.duration
let startedAt = 0
let timer: ReturnType<typeof setTimeout> | undefined
const holds = new Set<string>()

function resume() {
  if (timer || holds.size) return
  startedAt = Date.now()
  timer = setTimeout(() => emit('dismiss'), remaining)
}

function pause(reason: string) {
  holds.add(reason)
  if (!timer) return
  clearTimeout(timer)
  timer = undefined
  remaining -= Date.now() - startedAt
}

function release(reason: string) {
  holds.delete(reason)
  resume()
}

function act() {
  toast.onAction?.()
  emit('dismiss')
}

onMounted(resume)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- hover pause; focus pauses too -->
  <div
    class="toast-undo"
    @mouseenter="pause('hover')"
    @mouseleave="release('hover')"
    @focusin="pause('focus')"
    @focusout="release('focus')"
  >
    <p class="toast-undo__message">{{ toast.message }}</p>
    <button type="button" class="toast-undo__action" @click="act">{{ toast.actionLabel }}</button>
  </div>
</template>

<style scoped lang="scss">
.toast-undo {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  max-width: min(100%, 28rem);
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
  border: var(--border-thin) solid var(--line-rose-bonbon);
  border-radius: var(--radius-pill);
  background: var(--color-surface-raised);
  box-shadow: var(--shadow-overlay);
  pointer-events: auto;
  animation: rise var(--duration-base) var(--ease-out);
}

.toast-undo__message {
  flex: 1;
  min-width: 0;
}

.toast-undo__action {
  min-height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-text);
  font-weight: var(--font-weight-bold);

  &:hover {
    background: var(--color-primary-hover);
  }
}

@keyframes rise {
  from {
    opacity: 0;
    translate: 0 var(--space-2);
  }
}

@media (forced-colors: active) {
  .toast-undo {
    border: 2px solid CanvasText;
  }
}
</style>
