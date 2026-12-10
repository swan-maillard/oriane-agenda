<script setup lang="ts">
import { plural, type CategoryGroup } from '@oriane/domain'
import { Check } from 'lucide-vue-next'
import { paletteStyle } from '@/styles/palette'
import { groupKey } from './categoryStats'

/**
 * §7.8: one coloured tile per category (and « Sans catégorie »), name and active count.
 * `readonly`: tiles to look at, not to pick (no buttons, no model).
 */
defineProps<{ groups: CategoryGroup[]; readonly?: boolean }>()
const selected = defineModel<string>({ default: '' })
</script>

<template>
  <ul class="category-tiles" aria-label="Catégories">
    <li v-for="group in groups" :key="groupKey(group)">
      <component
        :is="readonly ? 'div' : 'button'"
        :type="readonly ? undefined : 'button'"
        class="category-tile"
        :class="{ 'category-tile--plain': !group.category, 'category-tile--static': readonly }"
        :style="group.category ? paletteStyle(group.category.color) : undefined"
        :aria-pressed="readonly ? undefined : selected === groupKey(group)"
        @click="readonly || (selected = groupKey(group))"
      >
        <span class="category-tile__name">{{ group.category?.name ?? 'Sans catégorie' }}</span>
        <span class="category-tile__count">
          {{
            group.count === 0
              ? 'Aucune tâche active'
              : plural(group.count, 'tâche active', 'tâches actives')
          }}
        </span>
        <Check
          v-if="!readonly && selected === groupKey(group)"
          class="category-tile__check"
          :size="16"
          aria-hidden="true"
        />
      </component>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.category-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.category-tile {
  position: relative;
  display: grid;
  gap: var(--space-1);
  width: 100%;
  height: 100%;
  padding: var(--space-3) var(--space-4);
  padding-inline-end: var(--space-8);
  border: var(--border-thin) solid var(--tone-line);
  border-radius: var(--radius-lg);
  background: var(--tone-bg);
  box-shadow: var(--shadow-card);
  text-align: start;
  transition: box-shadow var(--duration-fast) var(--ease-out);

  &:not(.category-tile--static):hover {
    box-shadow: var(--shadow-raised);
  }

  &--plain {
    border-color: var(--line-neutre);
    background: var(--color-surface-raised);
  }

  &[aria-pressed='true'] {
    border-color: var(--color-focus);
    box-shadow: 0 0 0 1px var(--color-focus);
  }
}

.category-tile__name {
  font-weight: var(--font-weight-medium);
  overflow-wrap: anywhere;
}

.category-tile__count {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.category-tile__check {
  position: absolute;
  inset-block-start: var(--space-3);
  inset-inline-end: var(--space-3);
  color: var(--color-focus);
}

@media (forced-colors: active) {
  .category-tile[aria-pressed='true'] {
    border: 3px double CanvasText;
  }
}
</style>
