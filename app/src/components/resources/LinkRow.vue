<script setup lang="ts">
import type { ResourceLink } from '@oriane/domain'
import { Copy, ExternalLink } from 'lucide-vue-next'
import AppButton from '@/components/ui/AppButton.vue'
import ChipTag from '@/components/ui/ChipTag.vue'
import type { PaletteKey } from '@/styles/palette'
import ItemActions from './ItemActions.vue'

const { link, category, canUp, canDown } = defineProps<{
  link: ResourceLink
  category: { name: string; color: PaletteKey } | null
  canUp: boolean
  canDown: boolean
}>()
const emit = defineEmits<{
  copy: []
  favorite: []
  edit: []
  up: []
  down: []
  remove: []
}>()
</script>

<template>
  <li class="link-row">
    <div class="link-row__main">
      <a :href="link.url" target="_blank" rel="noopener noreferrer" class="link-row__name">
        <span>{{ link.name }}</span>
        <ExternalLink class="link-row__icon" :size="14" aria-hidden="true" />
        <span class="visually-hidden">(s'ouvre dans un nouvel onglet)</span>
      </a>
      <p v-if="link.description || category" class="link-row__detail">
        <span v-if="link.description">{{ link.description }}</span>
        <ChipTag v-if="category" :name="category.name" :color="category.color" />
      </p>
    </div>
    <ItemActions
      :name="link.name"
      :favorite="link.favorite"
      :can-up="canUp"
      :can-down="canDown"
      @favorite="emit('favorite')"
      @edit="emit('edit')"
      @up="emit('up')"
      @down="emit('down')"
      @remove="emit('remove')"
    >
      <AppButton variant="secondary" size="sm" :icon="Copy" @click="emit('copy')"
        >Copier<span class="visually-hidden"> l'adresse : {{ link.name }}</span></AppButton
      >
    </ItemActions>
  </li>
</template>

<style scoped lang="scss">
// Same frame as a message row; narrow, the actions go under the name, on the right.
.link-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: var(--border-thin) solid var(--color-hairline);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
}

.link-row__main {
  display: grid;
  flex: 1 1 12rem;
  align-content: center;
  justify-items: start;
  min-width: 0;
  min-height: var(--control-height);
  padding: var(--space-1) var(--space-2);
}

// Inline, so a wrapped name keeps its icon after the last word.
.link-row__name {
  font-weight: var(--font-weight-bold);
  line-height: var(--target-min);
  overflow-wrap: break-word;
}

.link-row__icon {
  margin-inline-start: var(--space-1);
  vertical-align: -0.125em;
}

.link-row__detail {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  overflow-wrap: break-word;
}
</style>
