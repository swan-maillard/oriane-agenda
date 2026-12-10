import { computed, ref, type Ref } from 'vue'
import { dropIndex, dropMark } from './dragReorder'

/**
 * Pointer drag (mouse, pen and touch) from a handle that has `touch-action: none`. The list
 * element holds one `li` per item; `onDrop(from, to)` runs only when the position changed.
 */
export function useDragReorder(
  list: Ref<HTMLElement | null>,
  onDrop: (from: number, to: number) => void,
) {
  const from = ref(-1)
  const offset = ref(0)
  const target = ref(-1)
  let mids: number[] = []
  let startY = 0

  const items = () => [...(list.value?.querySelectorAll<HTMLElement>(':scope > li') ?? [])]

  function start(event: PointerEvent, index: number) {
    if (event.button !== 0) return
    mids = items().map((el) => {
      const r = el.getBoundingClientRect()
      return r.top + r.height / 2
    })
    from.value = index
    target.value = index
    startY = event.clientY
    offset.value = 0
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent) {
    if (from.value < 0) return
    offset.value = event.clientY - startY
    target.value = dropIndex(mids, from.value, (mids[from.value] ?? 0) + offset.value)
  }

  function end(commit: boolean) {
    const [a, b] = [from.value, target.value]
    from.value = -1
    offset.value = 0
    if (commit && a >= 0 && b !== a) onDrop(a, b)
  }

  const mark = computed(() =>
    from.value < 0 ? null : dropMark(mids.length, from.value, target.value),
  )

  return {
    dragging: from,
    offset,
    mark,
    handlers: {
      onPointerdown: start,
      onPointermove: move,
      onPointerup: () => end(true),
      onPointercancel: () => end(false),
      onKeydown: (event: KeyboardEvent) => {
        if (event.key === 'Escape' && from.value >= 0) end(false)
      },
    },
  }
}
