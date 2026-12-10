<script setup lang="ts">
import type { Category } from '@oriane/domain'
import { computed, ref } from 'vue'
import { useCategoryActions } from '@/composables/useEntityActions'
import { errorMessage } from '@/data/messages'
import { useDataStore } from '@/stores/data'
import { PALETTE_KEYS, type PaletteKey } from '@/styles/palette'
import CategoryForm from './CategoryForm.vue'
import CategoryRow from './CategoryRow.vue'
import { categoryTaskCount } from './categoryStats'

/** Create, rename, recolour, reorder and delete categories (specs §3.5, §7.8). */
const data = useDataStore()
const actions = useCategoryActions()

const ordered = computed(() => [...data.categories].sort((a, b) => a.position - b.position))
const nextColor = computed<PaletteKey>(
  () =>
    PALETTE_KEYS.find((key) => !data.categories.some((c) => c.color === key)) ??
    (PALETTE_KEYS[data.categories.length % PALETTE_KEYS.length] as PaletteKey),
)
const createError = ref('')
const formKey = ref(0)

function create(value: { name: string; color: PaletteKey }) {
  const result = actions.upsert(value)
  if ('error' in result) createError.value = errorMessage(result.error)
  else {
    createError.value = ''
    formKey.value++
  }
}

function save(
  category: Category,
  value: { name: string; color: PaletteKey },
  done: (e?: string) => void,
) {
  const result = actions.upsert({ id: category.id, ...value })
  done('error' in result ? errorMessage(result.error) : undefined)
}

function move(index: number, direction: -1 | 1) {
  const ids = ordered.value.map((c) => c.id)
  const [id] = ids.splice(index, 1)
  ids.splice(index + direction, 0, id as string)
  actions.reorder(ids)
}
</script>

<template>
  <div class="category-manager">
    <ul v-if="ordered.length > 0" class="category-manager__list">
      <li v-for="(category, index) in ordered" :key="category.id">
        <CategoryRow
          :category="category"
          :count="categoryTaskCount(data.tasks, category.id)"
          :first="index === 0"
          :last="index === ordered.length - 1"
          @save="(value, done) => save(category, value, done)"
          @move="move(index, $event)"
          @remove="actions.delete(category.id)"
        />
      </li>
    </ul>
    <p v-else class="category-manager__empty">
      Aucune catégorie pour l'instant. Créez la première ci-dessous.
    </p>
    <CategoryForm
      :key="formKey"
      :color="nextColor"
      :error="createError"
      submit-label="Ajouter la catégorie"
      @submit="create"
    />
  </div>
</template>

<style scoped lang="scss">
.category-manager {
  display: grid;
  gap: var(--space-4);
}

.category-manager__list {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.category-manager__empty {
  color: var(--color-text-muted);
}
</style>
