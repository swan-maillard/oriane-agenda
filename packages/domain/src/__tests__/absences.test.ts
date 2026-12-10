import { describe, expect, it } from 'vitest'
import { dateOfInstant, purgeDate, sortAbsences, validateAbsence } from '../index'
import type { Absence } from '../index'

describe('validateAbsence', () => {
  it('accepte une période dont la fin suit le début, même le même jour', () => {
    expect(validateAbsence({ label: 'Noël', startDate: '2026-12-21', endDate: '2026-12-31' })).toBe(
      null,
    )
    expect(validateAbsence({ label: '', startDate: '2026-12-21', endDate: '2026-12-21' })).toBe(
      null,
    )
  })
  it('refuse une date manquante ou une fin avant le début', () => {
    expect(validateAbsence({ label: '', startDate: null, endDate: '2026-12-21' })).toBe(
      'date_required',
    )
    expect(validateAbsence({ label: '', startDate: '2026-12-22', endDate: '2026-12-21' })).toBe(
      'end_before_start',
    )
  })
  it('refuse un libellé trop long', () => {
    const label = 'x'.repeat(121)
    expect(validateAbsence({ label, startDate: '2026-12-21', endDate: '2026-12-22' })).toBe(
      'label_too_long',
    )
  })
})

describe('purgeDate', () => {
  it('donne le jour de Paris trente jours après la mise à la corbeille', () => {
    expect(purgeDate('2026-12-10T10:00:00Z', dateOfInstant)).toBe('2027-01-09')
  })
})

describe('sortAbsences', () => {
  it('trie par date de début', () => {
    const a = { id: 'a', startDate: '2026-12-21' } as Absence
    const b = { id: 'b', startDate: '2026-12-01' } as Absence
    expect(sortAbsences([a, b]).map((x) => x.id)).toEqual(['b', 'a'])
  })
})
