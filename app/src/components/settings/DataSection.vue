<script setup lang="ts">
import BackupBlock from './BackupBlock.vue'
import SecurityBlock from './SecurityBlock.vue'
</script>

<template>
  <div class="data-section">
    <SecurityBlock />
    <BackupBlock />
  </div>
</template>

<style scoped lang="scss">
.data-section {
  display: grid;
  gap: var(--space-8);
}
</style>
