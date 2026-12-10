import { onBeforeUnmount, watch, type Ref } from 'vue'
import {
  isOutOfView,
  placeFloating,
  toTopLayer,
  viewportSize,
  type Align,
  type Side,
} from './floating'

/**
 * Keeps an open floating panel (`popover="manual"`) in the top layer, next to its anchor:
 * never clipped by a scrolling parent, never under a sticky bar. `onAway` runs when the anchor
 * scrolls out of view.
 */
export function useFloating(
  anchor: Readonly<Ref<HTMLElement | null>>,
  panel: Readonly<Ref<HTMLElement | null>>,
  open: () => boolean,
  options: { side?: Side; align?: Align; onAway: () => void },
) {
  function update() {
    const a = anchor.value
    const p = panel.value
    if (!a || !p) return
    const rect = a.getBoundingClientRect()
    const viewport = viewportSize()
    if (isOutOfView(rect, viewport)) {
      options.onAway()
      return
    }
    const placed = placeFloating(rect, { width: p.offsetWidth, height: p.offsetHeight }, viewport, {
      side: options.side,
      align: options.align,
    })
    p.style.top = `${placed.top}px`
    p.style.left = `${placed.left}px`
    p.dataset.side = placed.side
  }

  function listen(on: boolean) {
    const method = on ? 'addEventListener' : 'removeEventListener'
    window[method]('scroll', update, true)
    window[method]('resize', update)
  }

  // After the render, before the opener's `nextTick` moves the focus into the panel.
  watch(
    open,
    (isOpen) => {
      listen(false)
      if (!isOpen || !panel.value) return
      toTopLayer(panel.value, true)
      update()
      listen(true)
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => listen(false))
  return { update }
}
