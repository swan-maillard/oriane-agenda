import type { Task } from '@oriane/domain'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SearchResultItem from '../SearchResultItem.vue'

const task = (over: Partial<Task>): Task =>
  ({
    id: 't',
    title: 'Relancer la scolarité',
    description: '',
    status: 'todo',
    priority: 'moderate',
    plannedDate: '2026-12-08',
    dueDate: null,
    categoryId: null,
    completedAt: null,
    deletedAt: null,
    ...over,
  }) as Task

const render = (over: Partial<Task>) =>
  mount(SearchResultItem, {
    props: { task: task(over), query: 'scolarité', category: null, today: '2026-12-10' },
  })

describe('SearchResultItem', () => {
  it('signale une tâche en retard comme les cases', () => {
    const wrapper = render({})
    expect(wrapper.find('.due-badge--late-planned').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Prévue le')
  })

  it('ne signale pas de retard pour une tâche terminée', () => {
    const wrapper = render({ status: 'done', completedAt: '2026-12-09T10:00:00.000Z' })
    expect(wrapper.find('.due-badge').exists()).toBe(false)
    expect(wrapper.text()).toContain('Terminée le')
  })

  it('ne montre la priorité que si elle n’est pas modérée', () => {
    expect(render({ plannedDate: null }).find('.result__priority').exists()).toBe(false)
    expect(render({ priority: 'urgent' }).find('.result__priority').exists()).toBe(true)
  })
})
