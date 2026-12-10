<script setup lang="ts">
import type { MessageTemplate } from '@oriane/domain'
import { ChevronRight, Copy } from 'lucide-vue-next'
import { ref, useId } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import ChipTag from '@/components/ui/ChipTag.vue'
import type { PaletteKey } from '@/styles/palette'
import ItemActions from './ItemActions.vue'
import { templatePreview } from './validation'

const { template, category, canUp, canDown } = defineProps<{
  template: MessageTemplate
  category: { name: string; color: PaletteKey } | null
  canUp: boolean
  canDown: boolean
}>()
const emit = defineEmits<{
  copy: [what: 'body' | 'subject']
  favorite: []
  edit: []
  up: []
  down: []
  remove: []
}>()
const open = ref(false)
const panelId = useId()
</script>

<template>
  <li class="template-row">
    <div class="template-row__head">
      <h3 class="template-row__heading">
        <button
          type="button"
          class="template-row__toggle"
          :aria-expanded="open"
          :aria-controls="panelId"
          @click="open = !open"
        >
          <ChevronRight class="template-row__chevron" :size="18" aria-hidden="true" />
          <span class="template-row__label">
            <span>{{ template.title }}</span>
            <span v-if="!open && templatePreview(template)" class="template-row__preview">
              {{ templatePreview(template) }}
            </span>
          </span>
        </button>
      </h3>
      <ItemActions
        :name="template.title"
        :favorite="template.favorite"
        :can-up="canUp"
        :can-down="canDown"
        @favorite="emit('favorite')"
        @edit="emit('edit')"
        @up="emit('up')"
        @down="emit('down')"
        @remove="emit('remove')"
      >
        <AppButton variant="secondary" size="sm" :icon="Copy" @click="emit('copy', 'body')"
          >Copier<span class="visually-hidden"> le message : {{ template.title }}</span></AppButton
        >
      </ItemActions>
    </div>
    <div v-show="open" :id="panelId" class="template-row__content">
      <ChipTag v-if="category" :name="category.name" :color="category.color" />
      <p v-if="template.subject" class="template-row__subject">
        <span>Objet : {{ template.subject }}</span>
        <AppButton variant="ghost" size="sm" @click="emit('copy', 'subject')"
          >Copier l'objet</AppButton
        >
      </p>
      <p class="template-row__body">{{ template.body }}</p>
    </div>
  </li>
</template>

<style scoped lang="scss">
.template-row {
  padding: var(--space-2) var(--space-3);
  border: var(--border-thin) solid var(--color-hairline);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
}

// Same frame as a link row; narrow, the actions go under the title, on the right.
.template-row__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
}

.template-row__heading {
  flex: 1 1 12rem;
  min-width: 0;
  margin: 0;
  font-size: var(--font-size-md);
}

.template-row__toggle {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: var(--control-height);
  padding: 0 var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  font-weight: var(--font-weight-bold);
  text-align: start;
  overflow-wrap: break-word;

  &:hover {
    background: var(--color-hover);
  }
}

.template-row__label {
  display: grid;
  min-width: 0;
  padding-block: var(--space-1);
}

.template-row__preview {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-regular);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-row__chevron {
  flex: none;
  transition: rotate var(--duration-base) var(--ease-out);

  [aria-expanded='true'] > & {
    rotate: 90deg;
  }
}

.template-row__content {
  display: grid;
  gap: var(--space-2);
  justify-items: start;
  padding: var(--space-2) var(--space-2) var(--space-3);
}

.template-row__subject {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-weight: var(--font-weight-medium);
}

.template-row__body {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: break-word;
}
</style>
