import type { Slot } from '@oriane/domain'

export const SLOT_LABELS: Record<Slot, string> = {
  morning: 'Matin',
  afternoon: 'Après-midi',
  none: 'Sans horaire',
}

/** Row of the tasks carried onto today (§6.4), above the half-days. */
export const LATE_LABEL = 'En retard'

export const SLOT_OPTIONS: { value: Slot; label: string }[] = (
  ['morning', 'afternoon', 'none'] as const
).map((value) => ({ value, label: SLOT_LABELS[value] }))
