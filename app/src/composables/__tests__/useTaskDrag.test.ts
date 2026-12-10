import type { Task } from '@oriane/domain'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { dragState, dropIndex, LONG_PRESS_MS, useDropZone, useTaskDrag } from '../useTaskDrag'

const move = vi.hoisted(() => vi.fn())
vi.mock('@/components/planning/moveTask', () => ({ useMoveTask: () => ({ move }) }))

const box = (top: number, left = 0, width = 100, height = 40) => ({
  top,
  bottom: top + height,
  left,
  width,
})

describe('dropIndex', () => {
  it('place avant la première case sous le pointeur (colonne)', () => {
    const boxes = [box(0), box(50), box(100)]
    expect(dropIndex(boxes, 10, -5)).toBe(0)
    expect(dropIndex(boxes, 10, 45)).toBe(1)
    expect(dropIndex(boxes, 80, 60)).toBe(2)
    expect(dropIndex(boxes, 10, 500)).toBe(3)
  })

  it('tient compte de la position dans une rangée de cases côte à côte', () => {
    const row = [box(0, 0), box(0, 110), box(0, 220)]
    expect(dropIndex(row, 120, 20)).toBe(1)
    expect(dropIndex(row, 200, 20)).toBe(2)
  })
})

const task = { id: 't1', title: 'Appeler', status: 'todo', slot: 'morning' } as Task

/** A card and a target zone, mounted so the composables have their lifecycle. */
function harness() {
  let drag!: ReturnType<typeof useTaskDrag>
  const Host = defineComponent({
    setup() {
      drag = useTaskDrag()
      useDropZone(() => ({ place: { date: '2026-12-11', slot: 'afternoon' }, tasks: () => [] }))
      return () =>
        h('div', [
          h('div', { id: 'card', 'data-drag-id': 't1' }, [h('span', { id: 'title' })]),
          h('div', { id: 'zone', 'data-drop-zone': '2026-12-11|afternoon' }),
        ])
    },
  })
  const wrapper = mount(Host, { attachTo: document.body })
  const card = wrapper.find('#card').element as HTMLElement
  const zone = wrapper.find('#zone').element as HTMLElement
  const down = (pointerType: string) => {
    const e = new PointerEvent('pointerdown', { button: 0, clientX: 10, clientY: 10, pointerType })
    Object.defineProperty(e, 'currentTarget', { value: card })
    Object.defineProperty(e, 'target', { value: card.firstElementChild })
    drag.onPointerDown(e, {
      task,
      from: { date: '2026-12-10', slot: 'morning' },
      source: () => [task],
    })
  }
  const pointer = (type: string, x: number, y: number) =>
    window.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y }))
  return { wrapper, zone, down, pointer }
}

beforeEach(() => {
  move.mockClear()
  document.elementFromPoint = vi.fn()
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('useTaskDrag', () => {
  it('à la souris, déplace la case vers la zone survolée au relâchement', () => {
    const { zone, down, pointer, wrapper } = harness()
    vi.mocked(document.elementFromPoint).mockReturnValue(zone)
    down('mouse')
    pointer('pointermove', 12, 11)
    expect(dragState.activeId).toBeNull()
    pointer('pointermove', 40, 60)
    expect(dragState.activeId).toBe('t1')
    expect(dragState.over).toEqual({ key: '2026-12-11|afternoon', index: 0 })
    expect(document.querySelector('.drag-ghost')).not.toBeNull()
    pointer('pointerup', 40, 60)
    expect(move).toHaveBeenCalledWith(
      task,
      { date: '2026-12-10', slot: 'morning' },
      { date: '2026-12-11', slot: 'afternoon', index: 0 },
      { source: [task], target: [] },
    )
    expect(dragState.activeId).toBeNull()
    expect(document.querySelector('.drag-ghost')).toBeNull()
    wrapper.unmount()
  })

  it('Échap annule sans rien déplacer', () => {
    const { zone, down, pointer, wrapper } = harness()
    vi.mocked(document.elementFromPoint).mockReturnValue(zone)
    down('mouse')
    pointer('pointermove', 40, 60)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    pointer('pointerup', 40, 60)
    expect(move).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('au doigt, un glissement rapide fait défiler ; un appui long saisit la case', () => {
    vi.useFakeTimers()
    const { zone, down, pointer, wrapper } = harness()
    vi.mocked(document.elementFromPoint).mockReturnValue(zone)
    down('touch')
    pointer('pointermove', 10, 40)
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(dragState.activeId).toBeNull()

    down('touch')
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(dragState.activeId).toBe('t1')
    pointer('pointermove', 40, 60)
    pointer('pointerup', 40, 60)
    expect(move).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})
