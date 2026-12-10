<script setup lang="ts">
import { ArrowDown, ArrowUp, Pencil, Pin, PinOff, Trash2 } from 'lucide-vue-next'
import { computed } from 'vue'
import PopoverMenu from '@/components/ui/PopoverMenu.vue'
import type { MenuItem } from '@/components/ui/menuItem'

const { name, favorite, canUp, canDown } = defineProps<{
  /** Name of the link or message, to make the labels unambiguous. */
  name: string
  favorite: boolean
  canUp: boolean
  canDown: boolean
}>()
const emit = defineEmits<{ favorite: []; edit: []; up: []; down: []; remove: [] }>()

// The « Épinglés » heading already says which items are pinned: the pin lives in the menu.
const items = computed<MenuItem[]>(() => [
  favorite
    ? { id: 'favorite', label: 'Désépingler', icon: PinOff }
    : { id: 'favorite', label: 'Épingler', icon: Pin },
  { id: 'edit', label: 'Modifier', icon: Pencil },
  ...(canUp ? [{ id: 'up', label: 'Monter', icon: ArrowUp }] : []),
  ...(canDown ? [{ id: 'down', label: 'Descendre', icon: ArrowDown }] : []),
  { id: 'remove', label: 'Supprimer', icon: Trash2, danger: true },
])

function select(id: string) {
  if (id === 'favorite') emit('favorite')
  else if (id === 'edit') emit('edit')
  else if (id === 'up') emit('up')
  else if (id === 'down') emit('down')
  else emit('remove')
}
</script>

<template>
  <div class="item-actions">
    <slot />
    <PopoverMenu :label="`Autres actions : ${name}`" :items="items" @select="select" />
  </div>
</template>

<style scoped lang="scss">
.item-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-1);
  // Wrapped under the title on narrow rows, the actions stay on the right.
  margin-inline-start: auto;
}
</style>
