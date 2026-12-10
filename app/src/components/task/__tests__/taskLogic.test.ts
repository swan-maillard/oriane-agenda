import {
  createWorkCalendar,
  defaultSettings,
  type Recurrence,
  type Task,
  type TaskEvent,
} from '@oriane/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  formError,
  formFromRule,
  retargetForm,
  firstOccurrence,
  attachToRule,
  ruleChanges,
  ruleFromForm,
} from '../recurrenceForm'
import { diffPatch, draftOf, templateChanges, useAutosave } from '../taskDraft'
import { eventSentence, historyLines, planningWarningText } from '../taskText'

const TODAY = '2026-12-10'
const cal = createWorkCalendar(defaultSettings, [])

const task: Task = {
  id: 't1',
  title: 'Relancer les enseignants',
  status: 'todo',
  priority: 'moderate',
  categoryId: null,
  plannedDate: '2026-12-14',
  slot: 'morning',
  dueDate: null,
  description: '',
  subtasks: [],
  recurrenceId: null,
  occurrenceDate: null,
  slotRank: 0,
  priorityRank: null,
  createdAt: '2026-12-10T09:00:00.000Z',
  completedAt: null,
  deletedAt: null,
  updatedAt: '2026-12-10T09:00:00.000Z',
}

const ctx = { now: new Date('2026-12-10T10:00:00Z'), today: TODAY, newId: () => 'r1' }

const event = (over: Partial<TaskEvent>): TaskEvent => ({
  id: 'e',
  taskId: 't1',
  type: 'created',
  at: '2026-12-10T10:00:00.000Z',
  data: {},
  comment: null,
  undone: false,
  ...over,
})

afterEach(() => vi.useRealTimers())

describe('autosave', () => {
  it('enregistre une seule fois quand la saisie s’arrête', () => {
    vi.useFakeTimers()
    const save = vi.fn(() => null)
    const a = useAutosave(save, 600)
    a.schedule()
    vi.advanceTimersByTime(300)
    a.schedule()
    vi.advanceTimersByTime(599)
    expect(save).not.toHaveBeenCalled()
    expect(a.state.value).toBe('pending')
    vi.advanceTimersByTime(1)
    expect(save).toHaveBeenCalledTimes(1)
    expect(a.state.value).toBe('saved')
  })

  it('enregistre tout de suite à la fermeture, et dit l’erreur', () => {
    vi.useFakeTimers()
    const a = useAutosave(() => 'Le titre est obligatoire.', 600)
    a.flush()
    expect(a.state.value).toBe('idle')
    a.schedule()
    a.flush()
    expect(a.state.value).toBe('error')
    expect(a.error.value).toBe('Le titre est obligatoire.')
  })
})

describe('brouillon de la fiche', () => {
  it('ne garde que les champs changés', () => {
    const draft = { ...draftOf(task), title: 'Relancer', priority: 'urgent' as const }
    expect(diffPatch(task, draft)).toEqual({ title: 'Relancer', priority: 'urgent' })
    expect(diffPatch(task, draftOf(task))).toEqual({})
  })

  it('« Cette occurrence » ne touche pas la règle ; « Toutes les suivantes » porte le modèle', () => {
    const patch = { title: ' Tableau ', priority: 'low' as const, dueDate: '2026-12-20' }
    expect(templateChanges(patch, 'one')).toEqual({})
    expect(templateChanges(patch, 'future')).toEqual({ title: 'Tableau', priority: 'low' })
  })
})

describe('textes', () => {
  it('dit les avertissements en mots simples', () => {
    expect(planningWarningText({ code: 'past_date', date: '2026-12-01' }, TODAY)).toMatch(/passée/)
    expect(
      planningWarningText({ code: 'after_due', date: '2026-12-20', dueDate: '2026-12-18' }, TODAY),
    ).toBe('Cette date tombe après la date limite, le vendredi 18 décembre.')
    expect(
      planningWarningText(
        {
          code: 'non_working_day',
          date: '2026-12-25',
          day: { date: '2026-12-25', kind: 'holiday', label: 'Noël' },
          suggestion: '2026-12-28',
        },
        TODAY,
      ),
    ).toBe('Le vendredi 25 décembre est un jour férié (Noël).')
  })

  it('écrit l’historique en phrases, du plus récent au plus ancien, sans les annulés', () => {
    const lines = historyLines(
      [
        event({ id: 'a', data: { to: { plannedDate: null } } }),
        event({
          id: 'b',
          type: 'reminder_done',
          at: '2026-12-21T09:00:00.000Z',
          data: { to: { plannedDate: '2027-01-04', slot: 'morning' } },
          comment: 'Trois enseignants manquants',
        }),
        event({ id: 'c', type: 'completed', undone: true }),
      ],
      TODAY,
    )
    expect(lines.map((l) => l.id)).toEqual(['b', 'a'])
    expect(lines[0]).toMatchObject({
      date: 'Lundi 21 décembre',
      sentence: 'Relance effectuée, prochaine vérification le lundi 4 janvier 2027 au matin.',
      comment: 'Trois enseignants manquants',
    })
    expect(lines[1]?.sentence).toBe('Tâche créée, sans date.')
  })

  it('a une phrase pour chaque type d’événement', () => {
    const types: TaskEvent['type'][] = [
      'status_changed',
      'planned_changed',
      'postponed',
      'due_changed',
      'priority_changed',
      'category_changed',
      'title_changed',
      'follow_started',
      'check_done',
      'reopened',
      'comment',
      'deleted',
      'restored',
      'duplicated_from',
    ]
    for (const type of types) {
      const text = eventSentence(
        event({ type, data: { from: { status: 'todo' }, to: { status: 'follow' } } }),
        TODAY,
      )
      expect(text).toMatch(/\.$/)
      expect(text).not.toMatch(/undefined/)
    }
  })
})

describe('répétition', () => {
  it('suit la date choisie : jour de la semaine, jour du mois et début', () => {
    const form = formFromRule(undefined, { plannedDate: null }, '2026-12-10')
    const moved = retargetForm(form, '2026-12-10', '2026-12-14')
    expect(moved).toMatchObject({ weekdays: [1], monthDay: 14, startDate: '2026-12-14' })
  })

  it('garde les jours que la personne a choisis elle-même', () => {
    const form = {
      ...formFromRule(undefined, { plannedDate: null }, '2026-12-10'),
      weekdays: [2, 4],
    }
    expect(retargetForm(form, '2026-12-10', '2026-12-14').weekdays).toEqual([2, 4])
  })

  it('part de la date de la tâche et vérifie les jours et la fin', () => {
    const form = formFromRule(undefined, task, TODAY)
    expect(form).toMatchObject({ frequency: 'none', weekdays: [1], startDate: '2026-12-14' })
    expect(formError({ ...form, frequency: 'weekdays', weekdays: [] })).toMatch(/jour/)
    expect(formError({ ...form, endDate: '2026-12-01' })).toMatch(/fin/)
    expect(formError({ ...form, frequency: 'weekly' })).toBeNull()
  })

  it('crée la règle depuis la tâche et y attache la tâche comme première occurrence', () => {
    const form = { ...formFromRule(undefined, task, TODAY), frequency: 'weekly' as const }
    const rule = ruleFromForm(form, task, ctx)
    expect(rule).toMatchObject({
      id: 'r1',
      frequency: 'weekly',
      weekdays: [1],
      monthDay: null,
      template: { title: task.title, slot: 'morning' },
    })
    const occ = firstOccurrence(rule, cal)
    expect(occ).toEqual({ occurrenceDate: '2026-12-14', plannedDate: '2026-12-14' })
    const linked = attachToRule(task, rule, occ!, ctx.now)
    expect(linked).toMatchObject({ recurrenceId: 'r1', occurrenceDate: '2026-12-14' })
  })

  it('ne rend que ce qui change dans la règle', () => {
    const rule = ruleFromForm(
      { ...formFromRule(undefined, task, TODAY), frequency: 'weekly' },
      task,
      ctx,
    ) as Recurrence
    const form = formFromRule(rule, task, TODAY)
    expect(ruleChanges(rule, form)).toEqual({})
    expect(ruleChanges(rule, { ...form, weekdays: [3, 1], endDate: '2027-03-29' })).toEqual({
      weekdays: [1, 3],
      endDate: '2027-03-29',
    })
    expect(ruleChanges(rule, { ...form, frequency: 'monthly', monthDay: 5 })).toEqual({
      frequency: 'monthly',
      weekdays: [],
      monthDay: 5,
    })
  })
})
