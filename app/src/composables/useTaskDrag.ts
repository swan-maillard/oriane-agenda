import type { Task } from '@oriane/domain'
import { onBeforeUnmount, reactive, watchEffect } from 'vue'
import { useMoveTask, type CardPlace } from '@/components/planning/moveTask'

/** A list that accepts cards: a half-day of a day, or « À planifier » (date null). */
export interface DropZone {
  place: CardPlace
  /** Its cards in shown order. */
  tasks: () => readonly Task[]
}

export interface DragItem {
  task: Task
  from: CardPlace
  /** The cards of the list it comes from, in shown order. */
  source: () => readonly Task[]
}

const zones = new Map<string, DropZone>()

/** Shared drag state: the card being moved and where it would land. */
export const dragState = reactive({
  activeId: null as string | null,
  over: null as { key: string; index: number } | null,
})

export function zoneKey(place: CardPlace): string {
  return `${place.date ?? 'sans-date'}|${place.slot}`
}

/** Declares a drop zone while the component lives; bind `data-drop-zone` to the returned key. */
export function useDropZone(zone: () => DropZone): void {
  let key: string | null = null
  watchEffect(() => {
    if (key) zones.delete(key)
    const z = zone()
    key = zoneKey(z.place)
    zones.set(key, z)
  })
  onBeforeUnmount(() => {
    if (key) zones.delete(key)
  })
}

type Box = Pick<DOMRect, 'top' | 'bottom' | 'left' | 'width'>

/** Insertion index among cards laid out in rows (one or several per row). */
export function dropIndex(boxes: readonly Box[], x: number, y: number): number {
  const i = boxes.findIndex((b) => y < b.top || (y <= b.bottom && x < b.left + b.width / 2))
  return i < 0 ? boxes.length : i
}

const MOUSE_THRESHOLD = 6
const TOUCH_SLOP = 8
export const LONG_PRESS_MS = 450
const EDGE = 72
const IGNORED = '.task-card__check, .task-card__actions, [data-no-drag]'

/**
 * Pointer and touch drag of a card (§6.5, §9.15). A mouse drags after a few pixels; a finger
 * after a long press, so a swipe still scrolls. Escape cancels. Every move also exists by menu.
 */
export function useTaskDrag() {
  const mover = useMoveTask()
  let item: DragItem | null = null
  let card: HTMLElement | null = null
  let ghost: HTMLElement | null = null
  let start = { x: 0, y: 0 }
  let offset = { x: 0, y: 0 }
  let timer: ReturnType<typeof setTimeout> | undefined
  let touch = false

  function begin(x: number, y: number) {
    if (!item || !card) return
    const rect = card.getBoundingClientRect()
    offset = { x: x - rect.left, y: y - rect.top }
    ghost = card.cloneNode(true) as HTMLElement
    ghost.classList.add('drag-ghost')
    ghost.setAttribute('aria-hidden', 'true')
    Object.assign(ghost.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      width: `${rect.width}px`,
      pointerEvents: 'none',
      zIndex: 'var(--z-popover)',
      boxShadow: 'var(--shadow-overlay)',
      opacity: '0.92',
    })
    document.body.appendChild(ghost)
    dragState.activeId = item.task.id
    follow(x, y)
  }

  function follow(x: number, y: number) {
    if (!ghost) return
    ghost.style.transform = `translate(${x - offset.x}px, ${y - offset.y}px)`
    if (y < EDGE) window.scrollBy(0, -12)
    else if (y > window.innerHeight - EDGE) window.scrollBy(0, 12)
    const zoneEl = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-zone]')
    const key = zoneEl?.dataset.dropZone
    if (!zoneEl || !key || !zones.has(key)) {
      dragState.over = null
      return
    }
    const boxes = [...zoneEl.querySelectorAll<HTMLElement>('[data-drag-id]')]
      .filter((el) => el.dataset.dragId !== dragState.activeId)
      .map((el) => el.getBoundingClientRect())
    dragState.over = { key, index: dropIndex(boxes, x, y) }
  }

  function onMove(e: PointerEvent) {
    if (dragState.activeId) return follow(e.clientX, e.clientY)
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y)
    if (touch && moved > TOUCH_SLOP) cleanup()
    else if (!touch && moved > MOUSE_THRESHOLD) begin(e.clientX, e.clientY)
  }

  function onUp() {
    const over = dragState.over
    const zone = over ? zones.get(over.key) : undefined
    if (item && dragState.activeId && zone && over) {
      mover.move(
        item.task,
        item.from,
        { ...zone.place, index: over.index },
        {
          source: item.source(),
          target: zone.tasks(),
        },
      )
    }
    if (dragState.activeId) swallowClick()
    cleanup()
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') cleanup()
  }

  const onTouchMove = (e: TouchEvent) => dragState.activeId && e.preventDefault()
  const onContextMenu = (e: Event) => (timer || dragState.activeId) && e.preventDefault()

  function swallowClick() {
    const stop = (e: Event) => {
      e.stopPropagation()
      e.preventDefault()
    }
    window.addEventListener('click', stop, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0)
  }

  function cleanup() {
    clearTimeout(timer)
    timer = undefined
    ghost?.remove()
    ghost = null
    item = null
    card = null
    dragState.activeId = null
    dragState.over = null
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', cleanup)
    window.removeEventListener('keydown', onKey)
    document.removeEventListener('touchmove', onTouchMove)
    document.removeEventListener('contextmenu', onContextMenu)
  }

  function onPointerDown(e: PointerEvent, next: DragItem) {
    if (e.button !== 0 || item) return
    const target = e.target as HTMLElement | null
    if (target?.closest(IGNORED)) return
    item = next
    card = e.currentTarget as HTMLElement
    start = { x: e.clientX, y: e.clientY }
    touch = e.pointerType === 'touch'
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', cleanup)
    window.addEventListener('keydown', onKey)
    document.addEventListener('contextmenu', onContextMenu)
    if (touch) {
      document.addEventListener('touchmove', onTouchMove, { passive: false })
      timer = setTimeout(() => {
        timer = undefined
        begin(start.x, start.y)
      }, LONG_PRESS_MS)
    }
  }

  onBeforeUnmount(cleanup)
  return { onPointerDown, cancel: cleanup }
}
