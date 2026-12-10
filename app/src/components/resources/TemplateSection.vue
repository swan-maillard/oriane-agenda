<script setup lang="ts">
import { normalizeText, plural, type MessageTemplate } from '@oriane/domain'
import { MessageSquareText, Plus } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useTemplateActions } from '@/composables/useEntityActions'
import AppButton from '@/components/ui/AppButton.vue'
import CounterBadge from '@/components/ui/CounterBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { useToasts } from '@/components/ui/useToasts'
import { useDataStore } from '@/stores/data'
import TemplateDialog from './TemplateDialog.vue'
import TemplateRow from './TemplateRow.vue'
import { sortItems, splitPinned, swapTarget } from './validation'
import { useCategoryLookup } from './useCategoryLookup'
import { useCopy } from './useCopy'

const { query } = defineProps<{ query: string }>()
const data = useDataStore()
const actions = useTemplateActions()
const toasts = useToasts()
const copy = useCopy()
const categoryOf = useCategoryLookup()
const editing = ref<MessageTemplate | null>(null)
const dialogOpen = ref(false)

const shown = computed(() => {
  const q = normalizeText(query)
  const all = sortItems(data.templates)
  return q === ''
    ? all
    : all.filter((t) => normalizeText(`${t.title} ${t.subject} ${t.body}`).includes(q))
})
const filtering = computed(() => query.trim() !== '')
const groups = computed(() => splitPinned(shown.value))

function edit(template: MessageTemplate | null) {
  editing.value = template
  dialogOpen.value = true
}

function move(id: string, step: -1 | 1) {
  const pair = swapTarget(data.templates, id, step)
  if (!pair) return
  const [a, b] = pair
  actions.upsert({ ...a, position: b.position })
  actions.upsert({ ...b, position: a.position })
}

function remove(template: MessageTemplate) {
  actions.delete(template.id)
  toasts.push({
    message: `Message « ${template.title} » supprimé.`,
    onAction: () => actions.upsert(template),
  })
}
</script>

<template>
  <section aria-labelledby="templates-title" class="block">
    <header class="block__head">
      <h2 id="templates-title" class="block__title">
        Messages types
        <CounterBadge :count="shown.length" :label="plural(shown.length, 'message')" />
      </h2>
      <AppButton variant="secondary" size="sm" :icon="Plus" @click="edit(null)"
        >Ajouter un message</AppButton
      >
    </header>
    <template v-for="(items, key) in groups" :key="key">
      <h3 v-if="items.length && groups.pinned.length" class="block__group">
        {{ key === 'pinned' ? 'Épinglés' : 'Autres' }}
      </h3>
      <ul v-if="items.length" class="block__list">
        <TemplateRow
          v-for="template in items"
          :key="template.id"
          :template="template"
          :category="categoryOf(template.categoryId)"
          :can-up="!filtering && swapTarget(data.templates, template.id, -1) !== null"
          :can-down="!filtering && swapTarget(data.templates, template.id, 1) !== null"
          @copy="
            (what) =>
              copy(
                what === 'subject' ? template.subject : template.body,
                what === 'subject' ? 'Objet copié.' : 'Message copié.',
              )
          "
          @favorite="actions.upsert({ ...template, favorite: !template.favorite })"
          @edit="edit(template)"
          @up="move(template.id, -1)"
          @down="move(template.id, 1)"
          @remove="remove(template)"
        />
      </ul>
    </template>
    <EmptyState
      v-if="!shown.length"
      :icon="MessageSquareText"
      :title="filtering ? 'Aucun message ne correspond' : 'Vos messages types apparaîtront ici'"
    >
      {{
        filtering
          ? 'Essayez un autre mot.'
          : 'Une relance, une demande de pièces : écrivez-la une fois, copiez-la en un clic.'
      }}
    </EmptyState>
    <TemplateDialog v-model:open="dialogOpen" :template="editing" />
  </section>
</template>
