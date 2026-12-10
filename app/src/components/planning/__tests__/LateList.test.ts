import type { PlacedTask, Task } from '@oriane/domain'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import LateList from '../LateList.vue'

const placed = (id: string, plannedDate: string): PlacedTask => ({
  task: {
    id,
    title: `Tâche ${id}`,
    status: 'todo',
    priority: 'moderate',
    plannedDate,
    slot: 'none',
    dueDate: null,
    categoryId: null,
    createdAt: '2020-11-01T08:00:00.000Z',
    deletedAt: null,
  } as unknown as Task,
  due: null,
  carried: true,
  originDate: plannedDate,
})

describe('LateList', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('titre le groupe une fois, avec son compte, et ne garde que la date prévue sur la carte', () => {
    const wrapper = mount(LateList, {
      props: {
        items: [placed('a', '2020-11-30'), placed('b', '2020-12-01')],
        date: '2020-12-10',
        label: 'jeudi 10 décembre, en retard à reprendre',
      },
    })
    expect(wrapper.attributes('role')).toBe('group')
    expect(wrapper.attributes('aria-label')).toBe('jeudi 10 décembre, en retard à reprendre')
    expect(wrapper.get('.late-list__head').text()).toContain('En retard')
    expect(wrapper.get('.late-list__head').text()).toContain('2 tâches')
    expect(wrapper.text()).toContain('Prévue 30 nov.')
    expect(wrapper.text()).not.toContain('En retard · prévue')
  })
})
