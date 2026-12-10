<script setup lang="ts">
const { height = '3rem' } = defineProps<{ height?: string }>()
</script>

<template>
  <div class="skeleton-block" :style="{ height }" aria-hidden="true" />
</template>

<style scoped lang="scss">
.skeleton-block {
  border-radius: var(--radius-lg);
  background: var(--color-hover);
  animation: breathe 1.6s ease-in-out infinite;
}

@keyframes breathe {
  50% {
    opacity: 0.5;
  }
}
</style>
