<script setup lang="ts">
import { CalendarDays, X } from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, ref, useId, useTemplateRef } from 'vue'
import CalendarGrid from './CalendarGrid.vue'
import FieldFrame from './FieldFrame.vue'
import IconButton from './IconButton.vue'
import { formatLong, localToday, type DayInfo } from './calendarDates'
import { useFloating } from './useFloating'
import { trapTab } from './useFocusTrap'

const {
  label,
  hint,
  error,
  today = localToday(),
  dayInfo,
  placeholder = 'Choisir une date',
  hideLabel = false,
  display: shownAs,
  clearable = true,
} = defineProps<{
  label: string
  hideLabel?: boolean
  hint?: string
  error?: string
  /** `YYYY-MM-DD`, from the domain. */
  today?: string
  dayInfo?: (date: string) => DayInfo
  placeholder?: string
  /** Text of the button instead of the chosen date (e.g. the week shown). */
  display?: string
  /** Without it, no « × »: a date that must stay set (the planning's). */
  clearable?: boolean
}>()

const model = defineModel<string | null>({ default: null })
const id = useId()
const open = ref(false)
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const popover = useTemplateRef<HTMLElement>('popover')
const calendar = useTemplateRef<InstanceType<typeof CalendarGrid>>('calendar')
useFloating(trigger, popover, () => open.value, {
  side: 'bottom',
  align: 'start',
  onAway: () => hide(false),
})

const display = computed(
  () => shownAs ?? (model.value ? formatLong(model.value, today) : placeholder),
)

async function show() {
  open.value = true
  document.addEventListener('pointerdown', onOutside, true)
  await nextTick()
  await calendar.value?.focusCurrent()
}

function hide(restore = true) {
  open.value = false
  document.removeEventListener('pointerdown', onOutside, true)
  if (restore) trigger.value?.focus()
}

function onOutside(event: PointerEvent) {
  const target = event.target as Node
  if (!root.value?.contains(target) && !popover.value?.contains(target)) hide(false)
}

function pick(date: string) {
  model.value = date
  hide()
}

function clear() {
  model.value = null
  trigger.value?.focus()
}

function onPopoverKeydown(event: KeyboardEvent) {
  if (popover.value) trapTab(event, popover.value)
}

onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside, true))

/** Opens the calendar, focus on the chosen day (a required date the user left empty). */
defineExpose({ show })
</script>

<template>
  <FieldFrame
    :id="id"
    v-slot="{ describedBy, invalid }"
    :label="label"
    :hint="hint"
    :error="error"
    :hide-label="hideLabel"
  >
    <div ref="root" class="date-field">
      <button
        :id="id"
        ref="trigger"
        type="button"
        class="field-control date-field__trigger"
        :class="{ 'date-field__trigger--empty': !model, 'date-field__trigger--fixed': !clearable }"
        aria-haspopup="dialog"
        :aria-expanded="open"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        @click="open ? hide() : show()"
      >
        <CalendarDays :size="18" aria-hidden="true" />
        <span>{{ display }}</span>
      </button>
      <IconButton
        v-if="model && clearable"
        class="date-field__clear"
        size="sm"
        tooltip="none"
        :icon="X"
        label="Effacer la date"
        @click="clear"
      />
      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Tab trap only -->
      <div
        v-if="open"
        ref="popover"
        class="date-field__popover ui-floating"
        popover="manual"
        role="dialog"
        aria-modal="true"
        :aria-label="`Choisir : ${label}`"
        @keydown="onPopoverKeydown"
      >
        <CalendarGrid
          ref="calendar"
          :selected="model"
          :today="today"
          :day-info="dayInfo"
          @select="pick"
          @cancel="hide()"
        />
      </div>
    </div>
  </FieldFrame>
</template>

<style scoped lang="scss">
.date-field {
  position: relative;
}

.date-field__trigger {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding-inline-end: var(--space-10);
  text-align: start;
  text-transform: none;

  span::first-letter {
    text-transform: uppercase;
  }

  &--empty {
    color: var(--color-text-muted);
  }

  &--fixed {
    padding-inline-end: var(--space-4);
  }
}

.date-field__clear {
  position: absolute;
  inset-block-start: calc(var(--control-height) / 2);
  inset-inline-end: var(--space-2);
  translate: 0 -50%;
}

.date-field__popover {
  width: max-content;
  padding: var(--space-3);
  border-radius: var(--radius-lg);
}
</style>
