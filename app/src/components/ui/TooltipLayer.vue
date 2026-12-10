<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { placeFloating, toTopLayer, viewportSize, type Side } from './floating'

// One tooltip for the whole app, in the top layer: any element with `data-tooltip` gets it.
const HOVER_DELAY = 400
const tip = useTemplateRef<HTMLElement>('tip')
const text = ref('')
let host: HTMLElement | null = null
let timer: ReturnType<typeof setTimeout> | undefined

const hostOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>('[data-tooltip]') : null

function show(el: HTMLElement) {
  const el2 = tip.value
  if (!el2) return
  host = el
  text.value = el.dataset.tooltip ?? ''
  el2.hidden = false
  toTopLayer(el2, true)
  const side = (el.dataset.tooltipSide as Side | undefined) ?? 'bottom'
  const placed = placeFloating(
    el.getBoundingClientRect(),
    { width: el2.offsetWidth, height: el2.offsetHeight },
    viewportSize(),
    { side, gap: 4 },
  )
  el2.style.top = `${placed.top}px`
  el2.style.left = `${placed.left}px`
}

function hide() {
  clearTimeout(timer)
  host = null
  if (!tip.value) return
  toTopLayer(tip.value, false)
  tip.value.hidden = true
}

// Mouse only: a touch never leaves a tooltip stuck on screen.
function onPointerOver(event: PointerEvent) {
  const el = hostOf(event.target)
  if (event.pointerType !== 'mouse' || el === host) return
  hide()
  if (!el) return
  timer = setTimeout(() => {
    text.value = el.dataset.tooltip ?? ''
    // The text must be in place before measuring.
    requestAnimationFrame(() => show(el))
  }, HOVER_DELAY)
}

function onFocusIn(event: FocusEvent) {
  const el = hostOf(event.target)
  hide()
  if (el && el === event.target && el.matches(':focus-visible')) {
    text.value = el.dataset.tooltip ?? ''
    requestAnimationFrame(() => {
      if (document.activeElement === el) show(el)
    })
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && host) hide()
}

const onPointerOut = (event: PointerEvent) => !event.relatedTarget && hide()

const events: [string, (event: Event) => void][] = [
  ['pointerover', (e) => onPointerOver(e as PointerEvent)],
  ['pointerdown', hide],
  ['pointerout', (e) => onPointerOut(e as PointerEvent)],
  ['focusin', (e) => onFocusIn(e as FocusEvent)],
  ['focusout', hide],
  ['keydown', (e) => onKeydown(e as KeyboardEvent)],
]

onMounted(() => {
  for (const [name, fn] of events) document.addEventListener(name, fn, true)
  window.addEventListener('scroll', hide, true)
  window.addEventListener('blur', hide)
})
onBeforeUnmount(() => {
  hide()
  for (const [name, fn] of events) document.removeEventListener(name, fn, true)
  window.removeEventListener('scroll', hide, true)
  window.removeEventListener('blur', hide)
})
</script>

<template>
  <div ref="tip" class="ui-tooltip" popover="manual" aria-hidden="true" hidden>{{ text }}</div>
</template>
