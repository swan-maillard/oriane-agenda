<script setup lang="ts">
import { CloudOff } from 'lucide-vue-next'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'

defineProps<{ status: 'idle' | 'loading' | 'ready' | 'error' }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="status === 'idle' || status === 'loading'" class="list-state" aria-busy="true">
    <p class="visually-hidden" role="status">Chargement…</p>
    <SkeletonBlock height="2rem" />
    <SkeletonBlock height="4rem" />
    <SkeletonBlock height="4rem" />
    <SkeletonBlock height="4rem" />
  </div>
  <EmptyState v-else-if="status === 'error'" :icon="CloudOff" title="Vos tâches ne se chargent pas">
    Un problème est survenu. Réessayez.
    <template #action>
      <AppButton variant="secondary" @click="$emit('retry')">Réessayer</AppButton>
    </template>
  </EmptyState>
  <slot v-else />
</template>

<style scoped lang="scss">
.list-state {
  display: grid;
  gap: var(--space-3);
}
</style>
