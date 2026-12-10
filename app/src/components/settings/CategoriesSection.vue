<script setup lang="ts">
import { byCategory, plural } from '@oriane/domain'
import { Tags } from 'lucide-vue-next'
import { computed } from 'vue'
import CategoryTiles from '@/components/categories/CategoryTiles.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useDataStore } from '@/stores/data'

const data = useDataStore()
const groups = computed(() =>
  byCategory(data.tasks, data.categories).filter((g) => g.category !== null),
)
</script>

<template>
  <div class="categories-section">
    <div class="categories-section__bar">
      <p class="categories-section__count">
        {{ groups.length === 0 ? 'Aucune catégorie' : plural(groups.length, 'catégorie') }}
      </p>
      <AppButton variant="secondary" size="sm" :icon="Tags" to="/categories">
        Gérer les catégories
      </AppButton>
    </div>
    <CategoryTiles v-if="groups.length > 0" :groups="groups" readonly />
  </div>
</template>

<style scoped lang="scss">
.categories-section {
  display: grid;
  gap: var(--space-3);
}

.categories-section__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
}

.categories-section__count {
  margin: 0;
  color: var(--color-text-muted);
}
</style>
