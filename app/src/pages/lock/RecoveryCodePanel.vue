<script setup lang="ts">
import AppButton from '@/components/ui/AppButton.vue'

defineProps<{ code: string }>()
defineEmits<{ done: [] }>()
</script>

<template>
  <div class="recovery">
    <p>Votre code de secours remplace le code PIN si vous l'oubliez.</p>
    <p class="recovery__code">{{ code }}</p>
    <p>Notez-le et gardez-le hors de l'ordinateur. Il ne sera plus affiché.</p>
    <AppButton block @click="$emit('done')">J'ai noté le code</AppButton>
  </div>
</template>

<style scoped lang="scss">
.recovery {
  display: grid;
  gap: var(--space-4);

  p {
    margin: 0;
  }
}

.recovery__code {
  padding: var(--space-4);
  border: var(--border-thin) solid var(--color-hairline);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  text-align: center;
  white-space: nowrap;
  user-select: all;
}
</style>
