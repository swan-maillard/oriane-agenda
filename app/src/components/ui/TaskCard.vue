<script setup lang="ts">
import { BellRing, CalendarArrowUp, Eye, PanelRightOpen, RotateCcw } from 'lucide-vue-next'
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import {
  paletteStyle,
  type PaletteKey,
  type TaskPriority,
  type TaskStatus,
  type ToneKey,
} from '@/styles/palette'
import CheckboxRound from './CheckboxRound.vue'
import ChipTag from './ChipTag.vue'
import DueBadge from './DueBadge.vue'
import IconButton from './IconButton.vue'
import PopoverMenu from './PopoverMenu.vue'
import PriorityMark from './PriorityMark.vue'
import StatusIcon from './StatusIcon.vue'
import type { MenuItem } from './menuItem'

const props = withDefaults(
  defineProps<{
    title: string
    status: TaskStatus
    priority: TaskPriority
    /** Palette key chosen by the colour mode. */
    colorKey: ToneKey
    categoryName?: string | null
    categoryColor?: PaletteKey | null
    /** Hide the chip when the card colour already says the category. */
    showCategory?: boolean
    dueState?: 'overdue' | 'today' | 'soon' | null
    dueLabel?: string
    /** Planned date of a late task, e.g. « mardi »: shows « En retard · prévue mardi ». */
    carriedFrom?: string
    /** Planned date label, only in list views. */
    showDate?: string
    /** No priority mark: the group already names the priority. Modérée never shows one. */
    hidePriority?: boolean
    /** No « Suivi » label: the page already lists follow-ups only. */
    hideFollowChip?: boolean
    /** Completion label of a done task, e.g. « Terminée à 9 h 30 ». */
    completedLabel?: string
    /** A done task keeps plain text (no strike-through): the page lists done tasks only. */
    plainDone?: boolean
    /** Muted line under the meta, e.g. « Relancé le 3 déc. · Trois enseignants manquants ». */
    note?: string
    draggable?: boolean
    moreItems?: MenuItem[]
  }>(),
  { showCategory: true, dueState: null, moreItems: () => [] },
)

const emit = defineEmits<{
  complete: [done: boolean]
  open: []
  follow: []
  postpone: []
  reminder: []
  more: [id: string]
}>()

const done = computed(() => props.status === 'done')
const showPriority = computed(() => !props.hidePriority && props.priority !== 'moderate')
const menu = computed<MenuItem[]>(() => [
  { id: 'open', label: 'Ouvrir la fiche', icon: PanelRightOpen },
  ...(done.value ? [] : [{ id: 'postpone', label: 'Reporter', icon: CalendarArrowUp }]),
  props.status === 'follow'
    ? { id: 'reminder', label: 'Relance effectuée', icon: BellRing }
    : { id: 'follow', label: 'Suivre', icon: Eye },
  ...props.moreItems,
])

// Quick actions, also in the menu; the « Rouvrir » one is `complete(false)`.
const quick = computed(() => {
  const out = done.value ? [] : [{ id: 'postpone', label: 'Reporter', icon: CalendarArrowUp }]
  if (props.status === 'follow')
    out.push({ id: 'reminder', label: 'Relance effectuée', icon: BellRing })
  else if (props.status === 'todo') out.push({ id: 'follow', label: 'Suivre', icon: Eye })
  else if (done.value) out.push({ id: 'reopen', label: 'Rouvrir', icon: RotateCcw })
  return out
})

// The actions mount on the card's first hover or focus (always on touch screens); until then,
// plain buttons with the same names hold their place in the tab order and accessibility tree.
const armed = ref(typeof matchMedia === 'function' && matchMedia('(hover: none)').matches)
const actions = useTemplateRef<HTMLElement>('actions')

async function arm(stub?: number) {
  if (armed.value) return
  armed.value = true
  if (stub === undefined) return
  await nextTick()
  return actions.value?.querySelectorAll('button')[stub]
}

async function onFocusIn(event: FocusEvent) {
  const stub = (event.target as HTMLElement).dataset.stub
  ;(await arm(stub === undefined ? undefined : Number(stub)))?.focus()
}

function runQuick(id: string) {
  if (id === 'reopen') emit('complete', false)
  else emit(id as 'postpone')
}

function onMenu(id: string) {
  if (id === 'open' || id === 'postpone' || id === 'follow' || id === 'reminder') emit(id as 'open')
  else emit('more', id)
}
</script>

<template>
  <article
    class="task-card"
    :class="{
      'task-card--overdue': dueState === 'overdue' && !done,
      'task-card--done': done && !plainDone,
      'task-card--draggable': draggable,
    }"
    :style="paletteStyle(colorKey)"
    :draggable="draggable || undefined"
    @pointerenter="arm()"
    @focusin="onFocusIn"
  >
    <CheckboxRound
      class="task-card__check"
      :model-value="done"
      :label="`${done ? 'Rouvrir' : 'Terminer'} : ${title}`"
      @update:model-value="emit('complete', $event)"
    />
    <div class="task-card__body">
      <div class="task-card__head">
        <button
          type="button"
          class="task-card__open"
          :title="!showCategory && categoryName ? `${title} (${categoryName})` : title"
          @click="emit('open')"
        >
          <span class="task-card__title">{{ title }}</span>
          <span v-if="!showCategory && categoryName" class="visually-hidden">
            , catégorie : {{ categoryName }}
          </span>
        </button>
        <PriorityMark v-if="showPriority" class="task-card__priority" :priority="priority" />
        <span v-else-if="!hidePriority" class="visually-hidden">Priorité modérée</span>
      </div>
      <div class="task-card__meta">
        <DueBadge v-if="carriedFrom && !done" kind="late-planned" :date="carriedFrom" />
        <span v-if="showDate" class="task-card__date">{{ showDate }}</span>
        <span v-if="completedLabel" class="task-card__date">{{ completedLabel }}</span>
        <StatusIcon v-if="status === 'follow' && !hideFollowChip" status="follow" show-label />
        <ChipTag
          v-if="showCategory && categoryName && categoryColor"
          class="compact-hidden"
          :name="categoryName"
          :color="categoryColor"
        />
        <DueBadge v-if="dueState && !done" :kind="dueState" :date="dueLabel" />
      </div>
      <p v-if="note" class="task-card__note compact-hidden">{{ note }}</p>
    </div>
    <div ref="actions" class="task-card__actions">
      <template v-if="armed">
        <IconButton
          v-for="action in quick"
          :key="action.id"
          class="task-card__quick"
          size="sm"
          :icon="action.icon"
          :label="action.label"
          @click="runQuick(action.id)"
        />
        <PopoverMenu :label="`Actions : ${title}`" :items="menu" @select="onMenu" />
      </template>
      <template v-else>
        <button
          v-for="(action, index) in quick"
          :key="action.id"
          type="button"
          class="task-card__quick"
          :aria-label="action.label"
          :data-stub="index"
          @click="arm(index).then((b) => b?.click())"
        ></button>
        <button
          type="button"
          :aria-label="`Actions : ${title}`"
          aria-haspopup="menu"
          aria-expanded="false"
          :data-stub="quick.length"
          @click="arm(quick.length).then((b) => b?.click())"
        ></button>
      </template>
    </div>
  </article>
</template>

<style scoped lang="scss">
// Checkbox, title, meta and actions share the first line's centre; `--task-card-line` is its
// height, at least one target tall.
.task-card {
  --task-card-text: calc(var(--density-card-font-size) * var(--line-height-tight));
  --task-card-line: max(var(--target-min), calc(var(--task-card-text) + 0.375rem));

  position: relative;
  container-type: inline-size;
  // Off-screen cards skip layout and paint (long lists); the margin keeps the focus ring.
  content-visibility: auto;
  contain-intrinsic-size: auto var(--task-card-line);
  overflow-clip-margin: calc(var(--focus-width) + var(--focus-offset));
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: var(--density-card-gap);
  padding: var(--density-card-padding-y) var(--density-card-padding-x);
  border: var(--border-thin) solid var(--tone-line);
  border-radius: var(--density-card-radius);
  background: var(--tone-bg);
  box-shadow: var(--shadow-card);
  transition: box-shadow var(--duration-fast) var(--ease-out);

  &:hover {
    box-shadow: var(--shadow-raised);
  }

  &--draggable {
    cursor: grab;
  }

  &--overdue {
    border-color: var(--color-danger-line);
    box-shadow: 0 0 0 1px var(--color-danger-line);
  }
}

.task-card__check {
  position: relative;
  z-index: 1;
  margin-top: calc((var(--task-card-line) - var(--checkbox-size)) / 2);
}

.task-card__body {
  display: flex;
  flex-direction: var(--density-card-flow);
  gap: var(--space-1) var(--space-3);
  min-width: 0;
}

.task-card__head {
  display: flex;
  flex: 1 1 auto;
  align-items: start;
  gap: var(--space-1);
  min-width: 0;
}

.task-card__open {
  padding: 0;
  border: 0;
  background: transparent;
  flex: 1 1 auto;
  min-width: 0;
  text-align: start;
  font-size: var(--density-card-font-size);
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-tight);
  padding-block: calc((var(--task-card-line) - var(--task-card-text)) / 2);

  // The whole card opens the task; checkbox and actions sit above this layer.
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
  }

  &:focus-visible {
    outline: none;

    &::after {
      outline: var(--focus-width) solid var(--color-focus);
      outline-offset: var(--focus-offset);
    }
  }
}

.task-card__title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: var(--density-card-title-lines);
  line-clamp: var(--density-card-title-lines);
  overflow-wrap: break-word;

  // Compact clamps the title; the focused card shows it whole.
  .task-card:focus-within & {
    -webkit-line-clamp: none;
    line-clamp: none;
  }

  .task-card--done & {
    color: var(--color-text-muted);
    text-decoration: line-through;
    text-decoration-color: var(--tone-ink);
  }
}

.task-card__priority {
  flex: none;
  min-height: var(--task-card-line);
}

.task-card__meta {
  display: flex;
  flex: none;
  flex-wrap: var(--density-card-meta-wrap);
  align-self: flex-start; // on the title's first line, not centred on a two-line title
  align-items: center;
  gap: var(--space-1) var(--space-2);
  min-width: 0;
  min-height: var(--density-card-meta-height);

  &:empty {
    display: none;
  }
}

.task-card__date {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

.task-card__note {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-tight);
  overflow-wrap: break-word;
}

// Over the top-right corner, centred on the first line, on hover or focus only: the title and the
// meta keep the whole width, and the actions cover the end of the first line (all are in the menu).
.task-card__actions {
  position: absolute;
  z-index: 1;
  inset-block-start: 0;
  inset-inline-end: 0;
  display: flex;
  gap: var(--space-1);
  padding: calc(var(--density-card-padding-y) + (var(--task-card-line) - var(--target-min)) / 2)
    var(--space-1) var(--space-1) var(--space-4);
  border-start-end-radius: inherit;
  background: linear-gradient(to right, transparent, var(--tone-bg) var(--space-4));
  opacity: 0;
  pointer-events: none; // invisible buttons must not catch clicks meant for the title
  transition: opacity var(--duration-fast) var(--ease-out);

  .task-card:hover &,
  .task-card:focus-within &,
  &:has([aria-expanded='true']) {
    opacity: 1;
    pointer-events: auto;
  }
}

// The quick actions are also in the menu: on very narrow cards they stay there.
@container (max-width: 8rem) {
  .task-card__quick {
    display: none;
  }
}

// A narrow compact card keeps the title readable: the due badge shrinks to its icon.
@container (max-width: 13rem) {
  .task-card__meta :deep(.compact-only) {
    display: none;
  }
}

@media (hover: none) {
  .task-card {
    padding-inline-end: calc(var(--target-min) + var(--space-1));
  }

  .task-card__actions {
    opacity: 1;
    pointer-events: auto;
    background: transparent;
  }

  .task-card__quick {
    display: none;
  }
}

@media (forced-colors: active) {
  .task-card {
    border: 1px solid CanvasText;
  }

  .task-card--overdue {
    border: 3px double CanvasText;
  }
}
</style>
