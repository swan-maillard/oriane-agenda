import type { Task } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import {
  addHoliday,
  holidayRows,
  removeHoliday,
  sectionOf,
  toggleWorkday,
  trashRows,
} from '../settingsModel'

describe('sectionOf', () => {
  it('lit la section de l’adresse, Apparence sinon', () => {
    expect(sectionOf('donnees')).toBe('donnees')
    expect(sectionOf('inconnue')).toBe('apparence')
    expect(sectionOf(undefined)).toBe('apparence')
  })
})

const base = { extraHolidays: [], removedHolidays: [] }

describe('toggleWorkday', () => {
  it('ajoute en gardant l’ordre et refuse de retirer le dernier jour', () => {
    expect(toggleWorkday([1, 2, 3, 4, 5], 6, true)).toEqual([1, 2, 3, 4, 5, 6])
    expect(toggleWorkday([1, 2], 1, false)).toEqual([2])
    expect(toggleWorkday([2], 2, false)).toBeNull()
  })
})

describe('jours fériés', () => {
  it('liste les jours légaux de métropole', () => {
    const metro = holidayRows(2026, base).map((h) => h.date)
    expect(metro).toContain('2026-12-25')
    expect(metro).not.toContain('2026-12-26')
  })
  it('retire un jour légal sans le perdre, et le rétablit', () => {
    const removed = removeHoliday(base, '2026-12-25')
    expect(removed.removedHolidays).toEqual(['2026-12-25'])
    expect(
      holidayRows(2026, { ...base, ...removed }).find((h) => h.date === '2026-12-25'),
    ).toMatchObject({ removed: true })
    expect(addHoliday({ ...base, ...removed }, '2026-12-25').removedHolidays).toEqual([])
  })
  it('ajoute et retire un jour à la main', () => {
    const added = addHoliday(base, '2026-12-24')
    expect(added.extraHolidays).toEqual(['2026-12-24'])
    expect(holidayRows(2026, { ...base, ...added }).some((h) => h.date === '2026-12-24')).toBe(true)
    expect(removeHoliday({ ...base, ...added }, '2026-12-24').extraHolidays).toEqual([])
  })
})

describe('trashRows', () => {
  it('ne garde que les tâches supprimées, les plus récentes d’abord, avec le jour de purge', () => {
    const t = (id: string, deletedAt: string | null) => ({ id, deletedAt }) as Task
    const rows = trashRows([
      t('a', null),
      t('b', '2026-12-01T10:00:00Z'),
      t('c', '2026-12-05T10:00:00Z'),
    ])
    expect(rows.map((r) => r.task.id)).toEqual(['c', 'b'])
    expect(rows[0]?.purgeOn).toBe('2027-01-04')
  })
})
