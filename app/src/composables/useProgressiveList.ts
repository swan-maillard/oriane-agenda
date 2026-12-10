import {
  computed,
  onBeforeUnmount,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue'

/** Enough cards to fill a 1440 × 900 window in normal density, so nothing pops in above the fold. */
export const FIRST_ITEMS = 30
const STEP = 60

/**
 * The first `first` items at once, then `STEP` more per frame until the whole list is shown: a
 * long list appears without one long task. A list that changes keeps what is already shown.
 */
export function useProgressiveList<T>(
  source: MaybeRefOrGetter<readonly T[]>,
  first = FIRST_ITEMS,
): ComputedRef<readonly T[]> {
  const shown = shallowRef(first)
  let pending = false
  let stopped = false

  // Each step lands just after a paint, never in the frame that shows the page.
  function schedule() {
    pending = true
    requestAnimationFrame(() => setTimeout(grow))
  }

  function grow() {
    pending = false
    if (stopped) return
    shown.value += STEP
    if (shown.value < toValue(source).length) schedule()
  }

  watch(
    () => toValue(source).length,
    (length) => {
      if (!pending && shown.value < length) schedule()
    },
    { immediate: true },
  )
  onBeforeUnmount(() => (stopped = true))

  return computed(() => {
    const list = toValue(source)
    return shown.value >= list.length ? list : list.slice(0, shown.value)
  })
}
