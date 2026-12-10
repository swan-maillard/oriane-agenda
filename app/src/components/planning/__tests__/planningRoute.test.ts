import { describe, expect, it } from 'vitest'
import {
  anchorDate,
  calendarRedirect,
  dateParam,
  isBarePlanning,
  monthDayLink,
  monthParam,
  resolveView,
  stepWorkday,
  verticalRange,
  viewLocation,
} from '../planningRoute'

describe('vue Mois (D12)', () => {
  it('se choisit par ?vue=mois ou comme vue de départ, même sur un écran étroit', () => {
    expect(resolveView('planning', 'mois', 'week', false)).toBe('month')
    expect(resolveView('planning', undefined, 'month', true)).toBe('month')
    expect(resolveView('jour', undefined, 'month', false)).toBe('day')
  })

  it('met le mois dans l’URL', () => {
    expect(viewLocation('month', '2026-12-10', 'week')).toEqual({
      path: '/',
      query: { mois: '2026-12', vue: 'mois' },
    })
    expect(viewLocation('month', '2027-01-01', 'month')).toEqual({
      path: '/',
      query: { mois: '2027-01' },
    })
  })

  it('garde aujourd’hui dans le mois en cours, sinon le premier du mois', () => {
    expect(monthParam('2026-12', '2026-12-10')).toBe('2026-12-10')
    expect(monthParam('2027-02', '2026-12-10')).toBe('2027-02-01')
    expect(monthParam('2027-13', '2026-12-10')).toBe('2026-12-10')
    expect(monthParam(undefined, '2026-12-10')).toBe('2026-12-10')
  })

  it('ouvre un jour du mois avec son retour au mois', () => {
    expect(monthDayLink('2026-12-14')).toEqual({
      name: 'jour',
      params: { date: '2026-12-14' },
      query: { depuis: 'mois' },
    })
  })

  it('redirige l’ancien calendrier vers le mois, sa date gardée', () => {
    expect(calendarRedirect({})).toEqual({ path: '/', query: { vue: 'mois' } })
    expect(calendarRedirect({ date: '2027-03-15' })).toEqual({
      path: '/',
      query: { vue: 'mois', mois: '2027-03' },
    })
    expect(calendarRedirect({ mois: '2027-04' })).toEqual({
      path: '/',
      query: { vue: 'mois', mois: '2027-04' },
    })
    expect(calendarRedirect({ date: 'n’importe' })).toEqual({ path: '/', query: { vue: 'mois' } })
  })

  it('ne reprend la vue choisie que sur le planning sans rien dans l’URL', () => {
    expect(isBarePlanning('planning', {})).toBe(true)
    expect(isBarePlanning('planning', { semaine: '2026-12-07' })).toBe(false)
    expect(isBarePlanning('jour', {})).toBe(false)
  })
})

describe('resolveView', () => {
  it('suit la route jour, puis ?vue=, puis la vue de départ', () => {
    expect(resolveView('jour', 'semaine', 'week', false)).toBe('day')
    expect(resolveView('planning', 'liste', 'week', false)).toBe('vertical')
    expect(resolveView('planning', 'semaine', 'vertical', true)).toBe('week')
    expect(resolveView('planning', undefined, 'day', false)).toBe('day')
  })

  it('montre la liste par défaut sur un écran étroit', () => {
    expect(resolveView('planning', undefined, 'week', true)).toBe('vertical')
    expect(resolveView('planning', undefined, 'week', false)).toBe('week')
    expect(resolveView('planning', ['liste'], 'week', false)).toBe('vertical')
  })
})

describe('dateParam', () => {
  it('garde une date valide et remplace le reste', () => {
    expect(dateParam('2026-12-07', '2026-12-10')).toBe('2026-12-07')
    expect(dateParam('2026-13-40', '2026-12-10')).toBe('2026-12-10')
    expect(dateParam(undefined, '2026-12-10')).toBe('2026-12-10')
  })
})

describe('viewLocation', () => {
  it('met la semaine dans l’URL et ?vue= seulement hors vue par défaut', () => {
    expect(viewLocation('week', '2026-12-10', 'week')).toEqual({
      path: '/',
      query: { semaine: '2026-12-07' },
    })
    expect(viewLocation('vertical', '2026-12-10', 'week')).toEqual({
      path: '/',
      query: { semaine: '2026-12-07', vue: 'liste' },
    })
    expect(viewLocation('day', '2026-12-10', 'week')).toEqual({
      name: 'jour',
      params: { date: '2026-12-10' },
    })
  })
})

describe('dates des vues', () => {
  it('garde aujourd’hui dans la semaine en cours, sinon le lundi', () => {
    expect(anchorDate('2026-12-07', '2026-12-10')).toBe('2026-12-10')
    expect(anchorDate('2026-12-14', '2026-12-10')).toBe('2026-12-14')
    expect(verticalRange('2026-12-07', '2026-12-10')).toEqual({ from: '2026-12-10', days: 7 })
    expect(verticalRange('2026-12-14', '2026-12-10')).toEqual({ from: '2026-12-14', days: 7 })
  })

  it('passe au jour travaillé voisin', () => {
    const weekday = (d: string) => ![0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay())
    expect(stepWorkday('2026-12-11', 1, weekday)).toBe('2026-12-14')
    expect(stepWorkday('2026-12-14', -1, weekday)).toBe('2026-12-11')
    expect(stepWorkday('2026-12-14', 1, () => false)).toBe('2026-12-15')
  })
})
