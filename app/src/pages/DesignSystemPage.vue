<script setup lang="ts">
// Dev-only catalogue: every component in its states (route /design-system).
import ControlsSection from './design-system/ControlsSection.vue'
import PaletteSection from './design-system/PaletteSection.vue'
import TaskCardsSection from './design-system/TaskCardsSection.vue'
</script>

<template>
  <div class="design-system">
    <TaskCardsSection />
    <ControlsSection />
    <PaletteSection />
  </div>
</template>

<style lang="scss">
.design-system {
  display: grid;
  gap: var(--space-10);
  max-width: 72rem;
}

.ds-section {
  display: grid;
  gap: var(--space-4);

  > h2 {
    font-size: var(--font-size-lg);
  }
}

.ds-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.ds-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: var(--space-5);
  align-items: start;
}

.ds-stack {
  display: grid;
  gap: var(--space-4);
}
</style>
