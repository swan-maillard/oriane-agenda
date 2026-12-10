import { createWorkCalendar, defaultSettings, type Task } from '@oriane/domain'
import { describe, expect, it } from 'vitest'
import { cardModel, completedAtLabel, lateSinceLabel } from '../cardModel'
import { dropIndex, dropMark } from '../dragReorder'
import { dayTitle, groupByDay, periodRange } from '../completedPeriods'

function task(over: Partial<Task>): Task {
  return {
    id: 't',
    title: 'Tâche',
    status: 'todo',
    priority: 'moderate',
    plannedDate: null,
    dueDate: null,
    categoryId: null,
    priorityRank: null,
    completedAt: null,
    createdAt: '2026-12-01T08:00:00.000Z',
    deletedAt: null,
    ...over,
  } as Task
}

describe('dropIndex', () => {
  const mids = [10, 30, 50, 70]
  it('garde la place quand on ne dépasse personne', () => {
    expect(dropIndex(mids, 1, 30)).toBe(1)
  })
  it('descend après les éléments dont le milieu est dépassé', () => {
    expect(dropIndex(mids, 0, 60)).toBe(2)
    expect(dropIndex(mids, 0, 500)).toBe(3)
  })
  it('monte avant les éléments qui restent plus bas', () => {
    expect(dropIndex(mids, 3, 20)).toBe(1)
    expect(dropIndex(mids, 3, -100)).toBe(0)
  })
})

describe('dropMark', () => {
  it("n'affiche rien sans changement de place", () => {
    expect(dropMark(4, 2, 2)).toBeNull()
  })
  it('place le trait avant l’élément qui sera repoussé, ou après le dernier', () => {
    expect(dropMark(4, 0, 1)).toEqual({ index: 2, side: 'before' })
    expect(dropMark(4, 0, 3)).toEqual({ index: 3, side: 'after' })
    expect(dropMark(4, 3, 0)).toEqual({ index: 0, side: 'before' })
  })
})

describe('periodRange', () => {
  const none = { from: null, to: null }
  it('couvre aujourd’hui, la semaine (lundi à dimanche) ou tout', () => {
    expect(periodRange('today', '2026-12-10', none)).toEqual({
      from: '2026-12-10',
      to: '2026-12-10',
    })
    expect(periodRange('week', '2026-12-10', none)).toEqual({
      from: '2026-12-07',
      to: '2026-12-13',
    })
    expect(periodRange('all', '2026-12-10', none)).toEqual({})
  })
  it('accepte une période ouverte d’un côté', () => {
    expect(periodRange('custom', '2026-12-10', { from: '2026-11-01', to: null })).toEqual({
      from: '2026-11-01',
    })
  })
})

describe('groupByDay', () => {
  it('regroupe par jour de fin à Paris, du plus récent au plus ancien, dates en toutes lettres', () => {
    const done = [
      task({ id: 'a', completedAt: '2026-12-10T09:00:00.000Z' }),
      task({ id: 'b', completedAt: '2026-12-10T08:00:00.000Z' }),
      task({ id: 'c', completedAt: '2026-12-07T10:00:00.000Z' }),
    ]
    const groups = groupByDay(done, '2026-12-10')
    expect(groups.map((g) => [g.title, g.tasks.length])).toEqual([
      ["Aujourd'hui · jeudi 10 décembre", 2],
      ['Lundi 7 décembre', 1],
    ])
  })
  it('nomme hier avec sa date', () => {
    expect(dayTitle('2026-12-09', '2026-12-10')).toBe('Hier · mercredi 9 décembre')
  })
})

describe('cardModel', () => {
  const calendar = createWorkCalendar(defaultSettings, [])
  const categories = [
    {
      id: 'c1',
      name: 'Examens',
      color: 'lilas',
      position: 0,
      updatedAt: '',
    },
  ] as never
  const ctx = { today: '2026-12-10', calendar, categories, mode: 'category' as const }

  it('prend la couleur de la catégorie et garde son nom en pastille, même en mode catégorie', () => {
    const m = cardModel(task({ categoryId: 'c1' }), ctx)
    expect(m.colorKey).toBe('lilas')
    expect(m.showCategory).toBe(true)
    expect(m.categoryName).toBe('Examens')
  })
  it('dit « en retard » au lieu de la date prévue passée d’une tâche active', () => {
    const m = cardModel(task({ plannedDate: '2026-12-08' }), ctx)
    expect(m.carriedFrom).toBe('mardi')
    expect(m.showDate).toBeUndefined()
    expect(cardModel(task({ plannedDate: '2026-12-08', status: 'done' }), ctx).carriedFrom).toBe(
      undefined,
    )
    expect(cardModel(task({ plannedDate: '2026-12-10' }), ctx).carriedFrom).toBeUndefined()
  })
  it('garde le gris neutre sans catégorie et montre la pastille hors mode catégorie', () => {
    expect(cardModel(task({}), ctx).colorKey).toBe('neutre')
    expect(cardModel(task({ categoryId: 'c1' }), { ...ctx, mode: 'priority' }).showCategory).toBe(
      true,
    )
  })
  it('signale la date limite et écrit la date prévue en abrégé', () => {
    const m = cardModel(task({ dueDate: '2026-12-09', plannedDate: '2026-12-11' }), ctx)
    expect(m.dueState).toBe('overdue')
    expect(m.showDate).toBe('ven. 11 déc.')
    expect(cardModel(task({ plannedDate: '2026-12-11' }), ctx, false).showDate).toBeUndefined()
  })
  it('nomme le jour prévu d’une tâche en retard : hier, le jour de la semaine, puis la date', () => {
    expect(lateSinceLabel('2026-12-09', '2026-12-10')).toBe('hier')
    expect(lateSinceLabel('2026-12-04', '2026-12-10')).toBe('vendredi')
    expect(lateSinceLabel('2026-11-30', '2026-12-10')).toBe('30 nov.')
  })
  it('écrit l’heure de fin à l’heure de Paris', () => {
    expect(completedAtLabel('2026-12-10T08:05:00.000Z')).toBe('Terminée à 9 h 05')
    expect(completedAtLabel(null)).toBeUndefined()
  })
  it('montre aussi une date limite lointaine', () => {
    const m = cardModel(task({ dueDate: '2026-12-18' }), ctx)
    expect(m.dueState).toBe('soon')
    expect(m.dueLabel).toBe('ven. 18 déc.')
    expect(cardModel(task({ dueDate: '2026-12-18', status: 'done' }), ctx).dueState).toBeNull()
  })
})
