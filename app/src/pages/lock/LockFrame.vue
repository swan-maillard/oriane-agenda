<script setup lang="ts">
const { form = true } = defineProps<{ title: string; error?: string; form?: boolean }>()
defineEmits<{ submit: [] }>()
</script>

<template>
  <main class="lock-frame">
    <h1 class="lock-frame__title">{{ title }}</h1>
    <slot name="intro" />
    <form v-if="form" class="lock-frame__form" @submit.prevent="$emit('submit')">
      <slot />
      <p v-if="error" class="lock-frame__error" role="alert">{{ error }}</p>
      <slot name="actions" />
    </form>
    <div v-else class="lock-frame__form">
      <slot />
      <p v-if="error" class="lock-frame__error" role="alert">{{ error }}</p>
    </div>
    <div class="lock-frame__links"><slot name="links" /></div>
  </main>
</template>

<style scoped lang="scss">
.lock-frame {
  display: grid;
  // `safe`: a card taller than the window starts at the top and the page scrolls.
  align-content: safe center;
  gap: var(--space-4);
  box-sizing: border-box;
  margin: 0 auto;
  max-width: 26rem;
  min-height: 100dvh;
  padding: var(--space-6) var(--space-4);
}

.lock-frame__title {
  margin: 0;
  font-size: var(--font-size-xl);
}

.lock-frame__form {
  display: grid;
  gap: var(--space-4);
}

.lock-frame__error {
  margin: 0;
  padding: var(--space-3);
  border: var(--border-thin) solid var(--color-danger-line);
  border-radius: var(--radius-md);
  background: var(--color-danger-soft);
  color: var(--color-text);
}

.lock-frame__links {
  display: grid;
  gap: var(--space-2);
}
</style>
