<script setup lang="ts">
import { ref } from 'vue'
import LinkSection from '@/components/resources/LinkSection.vue'
import TemplateSection from '@/components/resources/TemplateSection.vue'
import SearchField from '@/components/ui/SearchField.vue'

const query = ref('')
</script>

<template>
  <div class="resources">
    <SearchField
      v-model="query"
      class="resources__filter"
      label="Filtrer les ressources"
      placeholder="Filtrer les liens et les messages"
    />
    <LinkSection :query="query" />
    <TemplateSection :query="query" />
  </div>
</template>

<style scoped lang="scss">
.resources {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
  align-items: start;
  gap: var(--space-6) var(--space-8);
  max-width: 75rem;
}

.resources__filter {
  grid-column: 1 / -1;
  max-width: 24rem;
}
</style>
