<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { nextTick, onBeforeUnmount, useId, useTemplateRef, watch } from 'vue'
import IconButton from './IconButton.vue'
import { focusableIn, trapTab } from './useFocusTrap'

const {
  title,
  size = 'md',
  side = false,
  focusTitle = false,
} = defineProps<{
  title: string
  /** `lg` is meant for the side panel: a detail form beside the page it belongs to. */
  size?: 'sm' | 'md' | 'lg'
  /** Panel docked to the right edge above 600 px; still a bottom sheet on phones. */
  side?: boolean
  /** Opens with the focus on the title rather than the first field (nothing typed by mistake). */
  focusTitle?: boolean
}>()
const open = defineModel<boolean>('open', { default: false })
defineSlots<{ default(): unknown; footer?(): unknown }>()

const titleId = useId()
const panel = useTemplateRef<HTMLElement>('panel')
const heading = useTemplateRef<HTMLElement>('heading')
let returnTo: HTMLElement | null = null

function close() {
  open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    close()
  } else if (panel.value) {
    trapTab(event, panel.value)
  }
}

function setBackground(locked: boolean) {
  document.body.style.overflow = locked ? 'hidden' : ''
  document.getElementById('app')?.toggleAttribute('inert', locked)
}

watch(
  open,
  async (isOpen) => {
    if (isOpen) {
      returnTo = document.activeElement as HTMLElement | null
      setBackground(true)
      await nextTick()
      const target = focusTitle
        ? heading.value
        : (panel.value?.querySelector<HTMLElement>('[autofocus]') ??
          focusableIn(panel.value as HTMLElement).find((el) => !el.closest('.dialog-sheet__close')))
      ;(target ?? panel.value)?.focus()
    } else {
      setBackground(false)
      returnTo?.focus()
      returnTo = null
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (open.value) setBackground(false)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="dialog-sheet" :class="{ 'dialog-sheet--side': side }">
      <div class="dialog-sheet__backdrop" aria-hidden="true" @click="close" />
      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Tab trap and Escape -->
      <div
        ref="panel"
        class="dialog-sheet__panel"
        :class="`dialog-sheet__panel--${size}`"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <header class="dialog-sheet__header">
          <h2
            :id="titleId"
            ref="heading"
            class="dialog-sheet__title"
            :tabindex="focusTitle ? -1 : undefined"
          >
            {{ title }}
          </h2>
          <IconButton class="dialog-sheet__close" :icon="X" label="Fermer" @click="close" />
        </header>
        <div class="dialog-sheet__body"><slot /></div>
        <footer v-if="$slots.footer" class="dialog-sheet__footer"><slot name="footer" /></footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.dialog-sheet {
  position: fixed;
  inset: 0;
  z-index: var(--z-dialog);
  display: grid;
  place-items: center;
  padding: var(--space-4);
}

.dialog-sheet__backdrop {
  position: absolute;
  inset: 0;
  background: var(--color-backdrop);
  animation: fade var(--duration-base) var(--ease-out);
}

.dialog-sheet__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(100%, 34rem);
  max-height: calc(100dvh - var(--space-8));
  border: var(--border-thin) solid var(--line-rose-petale);
  border-radius: var(--radius-xl);
  background: var(--color-sidebar);
  box-shadow: var(--shadow-overlay);
  overscroll-behavior: contain;
  animation: rise var(--duration-base) var(--ease-out);

  &--sm {
    width: min(100%, 26rem);
  }

  &--lg {
    width: min(100%, 36rem);
  }
}

.dialog-sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-4) var(--space-2) var(--space-6);
}

.dialog-sheet__title {
  font-size: var(--font-size-lg);

  // Focused only on opening, as a starting point: not a control, so no ring.
  &:focus {
    outline: none;
  }
}

.dialog-sheet__body {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-2) var(--space-6) var(--space-6);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.dialog-sheet__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-6);
  border-top: var(--border-thin) solid var(--color-hairline);
}

@media (min-width: calc(bp.$sheet + 1px)) {
  .dialog-sheet--side {
    place-items: stretch end;
    padding: 0;

    .dialog-sheet__panel {
      width: min(100%, 24rem);
      height: 100dvh;
      max-height: 100dvh;
      border-radius: var(--radius-xl) 0 0 var(--radius-xl);
    }

    .dialog-sheet__panel--lg {
      width: min(100%, 36rem);
    }
  }
}

@media (max-width: bp.$sheet) {
  .dialog-sheet {
    place-items: end stretch;
    padding: 0;
  }

  .dialog-sheet__panel,
  .dialog-sheet__panel--sm {
    width: 100%;
    max-height: 92dvh;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    padding-bottom: env(safe-area-inset-bottom);
  }
}

@keyframes fade {
  from {
    opacity: 0;
  }
}

@keyframes rise {
  from {
    opacity: 0;
    translate: 0 var(--space-2);
  }
}

@media (forced-colors: active) {
  .dialog-sheet__panel {
    border: 2px solid CanvasText;
  }
}
</style>
