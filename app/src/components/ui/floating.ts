export type Side = 'top' | 'bottom' | 'start' | 'end'
export type Align = 'start' | 'center' | 'end'

export interface Box {
  top: number
  left: number
  width: number
  height: number
}

export interface Placement {
  top: number
  left: number
  side: Side
}

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', start: 'end', end: 'start' }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

/**
 * Places a floating box next to its anchor, inside the viewport: it flips to the opposite side
 * when the preferred one lacks room, then shifts along the anchor to stay `margin` from the
 * edges. It never overlaps the anchor unless neither side can hold it.
 */
export function placeFloating(
  anchor: Box,
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  {
    side = 'bottom',
    align = 'center',
    gap = 6,
    margin = 8,
  }: { side?: Side; align?: Align; gap?: number; margin?: number } = {},
): Placement {
  const room: Record<Side, number> = {
    top: anchor.top - gap - margin,
    bottom: viewport.height - (anchor.top + anchor.height) - gap - margin,
    start: anchor.left - gap - margin,
    end: viewport.width - (anchor.left + anchor.width) - gap - margin,
  }
  const need = (s: Side) => (s === 'top' || s === 'bottom' ? size.height : size.width)
  let chosen = side
  if (room[side] < need(side) && room[OPPOSITE[side]] > room[side]) chosen = OPPOSITE[side]

  const vertical = chosen === 'top' || chosen === 'bottom'
  const cross = (start: number, length: number, own: number) =>
    align === 'start' ? start : align === 'end' ? start + length - own : start + (length - own) / 2

  let top: number
  let left: number
  if (vertical) {
    top = chosen === 'bottom' ? anchor.top + anchor.height + gap : anchor.top - gap - size.height
    left = cross(anchor.left, anchor.width, size.width)
  } else {
    left = chosen === 'end' ? anchor.left + anchor.width + gap : anchor.left - gap - size.width
    top = cross(anchor.top, anchor.height, size.height)
  }
  left = clamp(left, margin, Math.max(margin, viewport.width - margin - size.width))
  top = clamp(top, margin, Math.max(margin, viewport.height - margin - size.height))
  return { top: Math.round(top), left: Math.round(left), side: chosen }
}

/** True when no part of the anchor is left inside the viewport (an unmeasured one stays). */
export function isOutOfView(anchor: Box, viewport: { width: number; height: number }) {
  if (anchor.width === 0 && anchor.height === 0) return false
  return (
    anchor.top + anchor.height <= 0 ||
    anchor.top >= viewport.height ||
    anchor.left + anchor.width <= 0 ||
    anchor.left >= viewport.width
  )
}

/** Logical sides follow the writing direction; the app is left to right. */
export const viewportSize = () => ({
  width: document.documentElement.clientWidth,
  height: window.innerHeight,
})

/** Shows an element in the top layer when the browser can (the popover API), above everything. */
export function toTopLayer(el: HTMLElement, show: boolean) {
  const api = el as HTMLElement & { showPopover?: () => void; hidePopover?: () => void }
  if (!api.showPopover || !el.hasAttribute('popover')) return
  try {
    if (show) api.showPopover()
    else api.hidePopover?.()
  } catch {
    // Already in the requested state.
  }
}
