<script setup lang="ts">
import { Sparkles } from 'lucide-vue-next'
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAppUpdate } from '@/composables/useAppUpdate'

const { readyVersion, restart } = useAppUpdate()
const restarting = ref(false)

async function onRestart() {
  restarting.value = true
  try {
    await restart()
  } finally {
    restarting.value = false
  }
}
</script>

<template>
  <div v-if="readyVersion" class="update-pill" role="status">
    <Sparkles :size="16" aria-hidden="true" />
    <span class="update-pill__text">Nouvelle version prête</span>
    <AppButton variant="ghost" size="sm" :loading="restarting" @click="onRestart">
      Redémarrer
    </AppButton>
  </div>
</template>

<style scoped lang="scss">
.update-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding-inline: var(--space-3) var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--color-selected);
  font-size: var(--font-size-sm);
  white-space: nowrap;

  svg {
    color: var(--ink-primary);
  }
}
</style>
