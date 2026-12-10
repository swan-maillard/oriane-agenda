<script setup lang="ts">
import { Ellipsis } from 'lucide-vue-next'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  useId,
  useTemplateRef,
  type Component,
} from 'vue'
import type { MenuItem } from './menuItem'
import { useFloating } from './useFloating'

const {
  label,
  items,
  icon = Ellipsis,
  align = 'end',
} = defineProps<{
  /** Accessible name of the trigger. */
  label: string
  items: MenuItem[]
  icon?: Component
  align?: 'start' | 'end'
}>()
const emit = defineEmits<{ select: [id: string] }>()

const open = ref(false)
const menuId = useId()
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const menu = useTemplateRef<HTMLElement>('menu')

// Destructive entries come last, after a separator.
const ordered = computed(() => [
  ...items.filter((i) => !i.danger),
  ...items.filter((i) => i.danger),
])
const firstDanger = computed(() => ordered.value.findIndex((i) => i.danger))

useFloating(trigger, menu, () => open.value, {
  side: 'bottom',
  get align() {
    return align
  },
  onAway: () => hide(false),
})

const entries = () => [...(menu.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]

async function show(focus: 'first' | 'last' = 'first') {
  open.value = true
  document.addEventListener('pointerdown', onOutside, true)
  await nextTick()
  const list = entries()
  ;(focus === 'first' ? list[0] : list[list.length - 1])?.focus()
}

function hide(restore = true) {
  open.value = false
  document.removeEventListener('pointerdown', onOutside, true)
  if (restore) trigger.value?.focus()
}

function onOutside(event: PointerEvent) {
  const target = event.target as Node
  if (!root.value?.contains(target) && !menu.value?.contains(target)) hide(false)
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    void show(event.key === 'ArrowDown' ? 'first' : 'last')
  }
}

function onMenuKeydown(event: KeyboardEvent) {
  const list = entries()
  const index = list.indexOf(document.activeElement as HTMLElement)
  const targets: Record<string, number> = {
    ArrowDown: (index + 1) % list.length,
    ArrowUp: (index - 1 + list.length) % list.length,
    Home: 0,
    End: list.length - 1,
  }
  if (event.key in targets) {
    event.preventDefault()
    list[targets[event.key] as number]?.focus()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    hide()
  } else if (event.key === 'Tab') {
    hide(false)
  } else if (event.key.length === 1 && /\S/.test(event.key)) {
    // Type-ahead: the next entry starting with that letter.
    const key = event.key.toLocaleLowerCase('fr')
    const next = [...list.slice(index + 1), ...list.slice(0, index + 1)].find((el) =>
      el.textContent?.trim().toLocaleLowerCase('fr').startsWith(key),
    )
    next?.focus()
  }
}

function choose(id: string) {
  hide()
  emit('select', id)
}

onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside, true))
</script>

<template>
  <div ref="root" class="popover-menu">
    <button
      ref="trigger"
      type="button"
      class="popover-menu__trigger"
      :aria-label="label"
      :data-tooltip="open ? undefined : label"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      @click="open ? hide() : show()"
      @keydown="onTriggerKeydown"
    >
      <component :is="icon" :size="18" aria-hidden="true" />
    </button>
    <ul
      v-if="open"
      :id="menuId"
      ref="menu"
      class="popover-menu__list ui-floating"
      popover="manual"
      role="menu"
      tabindex="-1"
      :aria-label="label"
      @keydown="onMenuKeydown"
    >
      <li
        v-for="(item, index) in ordered"
        :key="item.id"
        role="none"
        :class="{ 'popover-menu__separated': index > 0 && index === firstDanger }"
      >
        <button
          type="button"
          role="menuitem"
          tabindex="-1"
          class="popover-menu__item"
          :class="{ 'popover-menu__item--danger': item.danger }"
          @click="choose(item.id)"
        >
          <component :is="item.icon" v-if="item.icon" :size="16" aria-hidden="true" />
          {{ item.label }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped lang="scss">
.popover-menu {
  position: relative;
  display: inline-block;
}

.popover-menu__trigger {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--target-min);
  height: var(--target-min);
  padding: 0;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;

  &::before {
    content: '';
    position: absolute;
    inset: calc(var(--space-1) * -1);
  }

  &:hover,
  &[aria-expanded='true'] {
    background: var(--color-hover);
  }
}

.popover-menu__list {
  min-width: 12rem;
  list-style: none;
}

.popover-menu__separated {
  margin-block-start: var(--space-1);
  padding-block-start: var(--space-1);
  border-block-start: var(--border-thin) solid var(--color-hairline);
}

.popover-menu__item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: start;
  white-space: nowrap;

  &:hover,
  &:focus-visible {
    background: var(--pastel-rose-petale);
  }

  svg {
    flex: none;
    color: var(--color-text-muted);
  }

  &--danger svg {
    color: var(--color-danger-ink);
  }
}
</style>
