<script setup lang="ts">
import { plural, type Category } from '@oriane/domain'
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import ChipTag from '@/components/ui/ChipTag.vue'
import IconButton from '@/components/ui/IconButton.vue'
import PopoverMenu from '@/components/ui/PopoverMenu.vue'
import type { MenuItem } from '@/components/ui/menuItem'
import type { PaletteKey } from '@/styles/palette'
import CategoryForm from './CategoryForm.vue'
import { deleteWarning } from './categoryStats'

const { category, count, first, last } = defineProps<{
  category: Category
  count: number
  first: boolean
  last: boolean
}>()
const emit = defineEmits<{
  save: [value: { name: string; color: PaletteKey }, done: (error?: string) => void]
  move: [direction: -1 | 1]
  remove: []
}>()

const mode = ref<'view' | 'edit' | 'delete'>('view')
const error = ref('')
const menu = computed<MenuItem[]>(() => [
  ...(first ? [] : [{ id: 'up', label: 'Monter', icon: ArrowUp }]),
  ...(last ? [] : [{ id: 'down', label: 'Descendre', icon: ArrowDown }]),
  { id: 'delete', label: 'Supprimer', icon: Trash2, danger: true },
])

function onMenu(id: string) {
  if (id === 'delete') mode.value = 'delete'
  else emit('move', id === 'up' ? -1 : 1)
}

function onSave(value: { name: string; color: PaletteKey }) {
  emit('save', value, (message) => {
    error.value = message ?? ''
    if (!message) mode.value = 'view'
  })
}
</script>

<template>
  <CategoryForm
    v-if="mode === 'edit'"
    :name="category.name"
    :color="category.color"
    :error="error"
    submit-label="Enregistrer"
    cancellable
    @submit="onSave"
    @cancel="((mode = 'view'), (error = ''))"
  />
  <div
    v-else-if="mode === 'delete'"
    class="category-row category-row--confirm"
    role="group"
    :aria-label="`Supprimer ${category.name}`"
  >
    <p>{{ deleteWarning(category.name, count) }}</p>
    <div class="category-row__actions">
      <AppButton variant="danger" @click="emit('remove')">Supprimer la catégorie</AppButton>
      <AppButton variant="ghost" @click="mode = 'view'">Conserver</AppButton>
    </div>
  </div>
  <div v-else class="category-row">
    <ChipTag class="category-row__chip" :name="category.name" :color="category.color" />
    <span class="category-row__count">{{ plural(count, 'tâche') }}</span>
    <div class="category-row__tools">
      <IconButton
        size="sm"
        :icon="Pencil"
        :label="`Modifier : ${category.name}`"
        @click="mode = 'edit'"
      />
      <PopoverMenu :label="`Actions : ${category.name}`" :items="menu" @select="onMenu" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.category-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  min-width: 0;

  &--confirm {
    display: grid;
    padding: var(--space-3);
    border-radius: var(--radius-md);
    border: var(--border-thin) solid var(--color-danger-line);
    background: var(--color-surface-raised);
  }
}

.category-row__chip {
  min-width: 0;
}

.category-row__count {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.category-row__tools {
  display: flex;
  gap: var(--space-1);
  margin-inline-start: auto;
}

.category-row__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
