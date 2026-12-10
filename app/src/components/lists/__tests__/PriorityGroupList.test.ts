import type { PriorityGroup, Task } from '@oriane/domain'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import PriorityGroupList from '../PriorityGroupList.vue'

const task = (id: string, rank: number | null = null, plannedDate: string | null = null): Task =>
  ({
    id,
    title: `Tâche ${id}`,
    status: 'todo',
    priority: 'urgent',
    plannedDate,
    dueDate: null,
    categoryId: null,
    priorityRank: rank,
    createdAt: '2026-12-01T08:00:00.000Z',
    deletedAt: null,
  }) as Task

const group = (tasks: Task[]): PriorityGroup => ({
  priority: 'urgent',
  tasks,
  count: tasks.length,
  manual: tasks.some((t) => t.priorityRank !== null),
})

const mountGroup = (g: PriorityGroup, reorderable = true) =>
  mount(PriorityGroupList, {
    props: { group: g, today: '2026-12-10', reorderable },
    attachTo: document.body,
  })

describe('PriorityGroupList', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('dit combien de tâches du groupe sont en retard', () => {
    const wrapper = mountGroup(
      group([task('a', null, '2026-12-08'), task('b', null, '2026-12-11')]),
    )
    expect(wrapper.get('h2').text()).toContain('dont 1 en retard')
    expect(
      mountGroup(group([task('c')]))
        .get('h2')
        .text(),
    ).not.toContain('en retard')
  })

  it('descend une tâche avec la flèche bas sur sa poignée', async () => {
    const wrapper = mountGroup(group([task('a'), task('b'), task('c')]))
    await wrapper.get('[data-grip="a"]').trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('reorder')).toEqual([['a', 1]])
    expect(wrapper.get('[role="status"]').text()).toBe('Tâche a : position 2 sur 3.')
  })

  it('ne sort pas de la liste au clavier', async () => {
    const wrapper = mountGroup(group([task('a'), task('b')]))
    await wrapper.get('[data-grip="a"]').trigger('keydown', { key: 'ArrowUp' })
    await wrapper.get('[data-grip="b"]').trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('reorder')).toBeUndefined()
  })

  it('propose Monter et Descendre dans le menu de chaque carte, selon sa place', async () => {
    const wrapper = mountGroup(group([task('a'), task('b'), task('c')]))
    const menus = wrapper.findAll('button[aria-haspopup="menu"]')
    await menus[1]?.trigger('click')
    await flushPromises()
    const labels = wrapper.findAll('[role="menuitem"]').map((i) => i.text())
    expect(labels).toContain('Monter')
    expect(labels).toContain('Descendre')
    await wrapper
      .findAll('[role="menuitem"]')
      .find((i) => i.text() === 'Monter')
      ?.trigger('click')
    expect(wrapper.emitted('reorder')).toEqual([['b', 0]])
  })

  it("n'offre « Revenir à l'ordre automatique » qu'une fois l'ordre manuel", async () => {
    expect(mountGroup(group([task('a'), task('b')])).text()).not.toContain('Revenir')
    const manual = mountGroup(group([task('a', 0), task('b', 1)]))
    expect(manual.text()).toContain("Revenir à l'ordre automatique")
    await manual
      .findAll('button')
      .find((b) => b.text().includes('Revenir'))
      ?.trigger('click')
    expect(manual.emitted('reset')).toHaveLength(1)
  })

  it('sans réordonnancement (filtres actifs) : ni poignée ni Monter', () => {
    const wrapper = mountGroup(group([task('a'), task('b')]), false)
    expect(wrapper.find('[data-grip]').exists()).toBe(false)
  })

  it('sans poignée, la carte prend toute la ligne (filtres actifs)', () => {
    const rows = mountGroup(group([task('a')]), false).findAll('.priority-row')
    expect(rows.every((r) => r.classes('priority-row--grip'))).toBe(false)
    const grip = mountGroup(group([task('a')])).findAll('.priority-row')
    expect(grip.every((r) => r.classes('priority-row--grip'))).toBe(true)
  })
})
