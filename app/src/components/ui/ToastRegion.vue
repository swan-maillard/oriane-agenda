<script setup lang="ts">
import ToastUndo from './ToastUndo.vue'
import { useToasts } from './useToasts'

const { toasts, dismiss } = useToasts()
</script>

<template>
  <!-- Always in the DOM so screen readers announce the bandeau; it never takes the focus. -->
  <div class="toast-region" role="status">
    <ToastUndo
      v-for="toast in toasts"
      :key="toast.id"
      :toast="toast"
      @dismiss="dismiss(toast.id)"
    />
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.toast-region {
  position: fixed;
  z-index: var(--z-toast);
  inset-inline: var(--space-4);
  inset-block-end: calc(var(--space-6) + env(safe-area-inset-bottom));
  display: grid;
  justify-items: center;
  pointer-events: none;
}

// Above the floating « Nouvelle tâche » button of small screens.
@media (max-width: bp.$sheet) {
  .toast-region {
    inset-block-end: calc(
      var(--space-6) + var(--control-height) + var(--space-3) + env(safe-area-inset-bottom)
    );
  }
}
</style>
