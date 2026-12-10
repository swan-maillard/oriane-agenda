<script setup lang="ts">
import { normalizeText, plural, type ResourceLink } from '@oriane/domain'
import { Link, Plus } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useResourceActions } from '@/composables/useEntityActions'
import AppButton from '@/components/ui/AppButton.vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { useToasts } from '@/components/ui/useToasts'
import { useDataStore } from '@/stores/data'
import LinkDialog from './LinkDialog.vue'
import LinkRow from './LinkRow.vue'
import { sortItems, splitPinned, swapTarget } from './validation'
import { useCategoryLookup } from './useCategoryLookup'
import { useCopy } from './useCopy'

const { query } = defineProps<{ query: string }>()
const data = useDataStore()
const actions = useResourceActions()
const toasts = useToasts()
const copy = useCopy()
const categoryOf = useCategoryLookup()
const editing = ref<ResourceLink | null>(null)
const dialogOpen = ref(false)

const shown = computed(() => {
  const q = normalizeText(query)
  const all = sortItems(data.resources)
  return q === ''
    ? all
    : all.filter((l) => normalizeText(`${l.name} ${l.description} ${l.url}`).includes(q))
})
const filtering = computed(() => query.trim() !== '')
const groups = computed(() => splitPinned(shown.value))

function edit(link: ResourceLink | null) {
  editing.value = link
  dialogOpen.value = true
}

function move(id: string, step: -1 | 1) {
  const pair = swapTarget(data.resources, id, step)
  if (!pair) return
  const [a, b] = pair
  actions.upsert({ ...a, position: b.position })
  actions.upsert({ ...b, position: a.position })
}

function remove(link: ResourceLink) {
  actions.delete(link.id)
  toasts.push({
    message: `Lien « ${link.name} » supprimé.`,
    onAction: () => actions.upsert(link),
  })
}
</script>

<template>
  <section aria-labelledby="links-title" class="block">
    <header class="block__head">
      <h2 id="links-title" class="block__title">
        Liens utiles
        <CounterBadge :count="shown.length" :label="plural(shown.length, 'lien')" />
      </h2>
      <AppButton variant="secondary" size="sm" :icon="Plus" @click="edit(null)"
        >Ajouter un lien</AppButton
      >
    </header>
    <template v-for="(items, key) in groups" :key="key">
      <h3 v-if="items.length && groups.pinned.length" class="block__group">
        {{ key === 'pinned' ? 'Épinglés' : 'Autres' }}
      </h3>
      <ul v-if="items.length" class="block__list">
        <LinkRow
          v-for="link in items"
          :key="link.id"
          :link="link"
          :category="categoryOf(link.categoryId)"
          :can-up="!filtering && swapTarget(data.resources, link.id, -1) !== null"
          :can-down="!filtering && swapTarget(data.resources, link.id, 1) !== null"
          @copy="copy(link.url, 'Adresse copiée.')"
          @favorite="actions.upsert({ ...link, favorite: !link.favorite })"
          @edit="edit(link)"
          @up="move(link.id, -1)"
          @down="move(link.id, 1)"
          @remove="remove(link)"
        />
      </ul>
    </template>
    <EmptyState
      v-if="!shown.length"
      :icon="Link"
      :title="filtering ? 'Aucun lien ne correspond' : 'Vos liens utiles apparaîtront ici'"
    >
      {{
        filtering
          ? 'Essayez un autre mot.'
          : "L'intranet, le tableau de suivi, les formulaires : un clic et c'est ouvert."
      }}
    </EmptyState>
    <LinkDialog v-model:open="dialogOpen" :link="editing" />
  </section>
</template>

<style lang="scss">
.block {
  display: grid;
  gap: var(--space-3);
}

.block__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

// Same heading as the groups of the list pages: name and count.
.block__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.block__group {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

.block__list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
