import { occurrenceId, type Recurrence, type Task } from '@oriane/domain'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useTaskActions } from '@/composables/useTaskActions'
import { useDataStore } from '@/stores/data'
import QuickCreateDialog from '../QuickCreateDialog.vue'
import TaskRecurrence from '../TaskRecurrence.vue'
import TaskSheet from '../TaskSheet.vue'
import { findTask } from '../taskLookup'

const dispatch = vi.fn()
vi.mock('@/data/commands', () => ({ dispatch: (...a: unknown[]) => dispatch(...a) }))
vi.mock('@/data/queries', () => ({ taskEvents: () => Promise.resolve([]) }))
const start = vi.fn<(id: string, form: unknown) => string | null>(() => null)
vi.mock('../useRecurrenceSetup', () => ({ useRecurrenceSetup: () => ({ start }) }))

const NOW = new Date('2026-12-10T09:00:00Z')

// Every Monday from 7 December: the 14 December one is only previewed.
const rule: Recurrence = {
  id: '6f1c9a52-3b7e-4d0a-9c11-2f5a8e7b4d10',
  template: {
    title: 'Mettre à jour le tableau de suivi',
    description: '',
    priority: 'moderate',
    categoryId: null,
    slot: 'morning',
    subtasks: [],
  },
  frequency: 'weekly',
  weekdays: [1],
  monthDay: null,
  startDate: '2026-12-07',
  endDate: null,
  nonWorkingRule: 'postpone',
  pausedFrom: null,
  pausedUntil: null,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
}
const MONDAY = '2026-12-14'
const id = occurrenceId(rule.id, MONDAY)

const plain: Task = {
  id: 't1',
  title: 'Appeler l’étudiant',
  status: 'todo',
  priority: 'moderate',
  categoryId: null,
  plannedDate: '2026-12-11',
  slot: 'none',
  dueDate: null,
  description: '',
  subtasks: [],
  recurrenceId: null,
  occurrenceDate: null,
  slotRank: 0,
  priorityRank: null,
  createdAt: NOW.toISOString(),
  completedAt: null,
  deletedAt: null,
  updatedAt: NOW.toISOString(),
}

const upserted = () =>
  dispatch.mock.calls
    .filter(([c]) => c === 'task.upsert')
    .map(([, p]) => (p as { task: Task }).task)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  vi.setSystemTime(NOW)
  setActivePinia(createPinia())
  const data = useDataStore()
  data.tasks = [plain]
  data.recurrences = [rule]
  dispatch.mockClear()
  start.mockClear()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('occurrence prévue mais pas encore créée', () => {
  it('se retrouve par son id déterministe', () => {
    expect(findTask(id)).toMatchObject({ id, plannedDate: MONDAY, virtual: true })
  })

  it('est créée avec son id quand on la déplace, puis déplacée', () => {
    const result = useTaskActions().postponeTask(id, { date: '2026-12-15', slot: 'none' }, 'drag')
    expect('error' in result).toBe(false)
    const [created, moved] = upserted()
    expect(created).toMatchObject({ id, plannedDate: MONDAY, recurrenceId: rule.id })
    expect(created).not.toHaveProperty('virtual')
    expect(moved).toMatchObject({ id, plannedDate: '2026-12-15' })
  })

  it('n’est pas créée quand l’action est refusée', () => {
    const result = useTaskActions().reopenTask(id, {
      status: 'todo',
      plannedDate: null,
      slot: 'none',
    })
    expect('error' in result).toBe(true)
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('s’ouvre dans la fiche sans être créée, et l’est au premier changement', async () => {
    const wrapper = mount(TaskSheet, {
      props: { open: true, taskId: id },
      attachTo: document.body,
    })
    await flushPromises()
    const title = document.querySelector<HTMLInputElement>('input[autocomplete="off"]')
    expect(title?.value).toBe(rule.template.title)
    expect(dispatch).not.toHaveBeenCalled()
    title!.value = 'Mettre à jour le tableau (version finale)'
    title!.dispatchEvent(new Event('input'))
    await wrapper.setProps({ open: false })
    expect(upserted().map((t) => t.id)).toEqual([id, id])
    expect(upserted()[1]?.title).toBe('Mettre à jour le tableau (version finale)')
    wrapper.unmount()
  })
})

describe('répétition programmée depuis une tâche', () => {
  it('garde la date de début choisie', async () => {
    const wrapper = mount(TaskRecurrence, { props: { task: plain } })
    await wrapper.get('button').trigger('click')
    await wrapper.get('select').setValue('weekly')
    const startField = wrapper
      .findAllComponents({ name: 'DateField' })
      .find((f) => f.props('label') === 'À partir du')
    startField!.vm.$emit('update:modelValue', '2027-01-04')
    await nextTick()
    const program = wrapper.findAll('button').find((b) => b.text() === 'Programmer la répétition')
    await program!.trigger('click')
    expect(start).toHaveBeenCalledWith('t1', expect.objectContaining({ startDate: '2027-01-04' }))
  })
})

describe('nouvelle tâche', () => {
  it('ouvre le calendrier quand un suivi n’a pas de date (§9.2)', async () => {
    const wrapper = mount(QuickCreateDialog, {
      props: { open: false, defaults: { status: 'follow' } },
      attachTo: document.body,
    })
    await wrapper.setProps({ open: true })
    await flushPromises()
    const name = document.querySelector<HTMLInputElement>('input[autocomplete="off"]')
    name!.value = 'Relancer la scolarité'
    name!.dispatchEvent(new Event('input'))
    document.querySelector('form')!.dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(document.body.textContent).toContain('Choisissez une date de vérification.')
    expect(document.querySelector('[aria-label="Choisir : Date de vérification"]')).not.toBeNull()
    expect(dispatch).not.toHaveBeenCalled()
    // Échap ferme le calendrier, pas la fenêtre : le nom saisi reste.
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
    await flushPromises()
    expect(document.querySelector('[aria-label="Choisir : Date de vérification"]')).toBeNull()
    expect(wrapper.emitted('close')).toBeUndefined()
    wrapper.unmount()
  })
})
