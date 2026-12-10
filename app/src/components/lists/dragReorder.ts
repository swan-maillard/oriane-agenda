/**
 * Index the dragged item takes once dropped, from the vertical midpoints of every item as they
 * were when the drag began and the current centre of the dragged item.
 */
export function dropIndex(midpoints: readonly number[], from: number, centre: number): number {
  return midpoints.filter((mid, i) => i !== from && mid < centre).length
}

/** Where the drop line goes, as an index in the original list and a side. */
export function dropMark(
  count: number,
  from: number,
  to: number,
): { index: number; side: 'before' | 'after' } | null {
  if (to === from || count < 2) return null
  const others = Array.from({ length: count }, (_, i) => i).filter((i) => i !== from)
  const before = others[to]
  return before === undefined
    ? { index: others[others.length - 1] as number, side: 'after' }
    : { index: before, side: 'before' }
}
