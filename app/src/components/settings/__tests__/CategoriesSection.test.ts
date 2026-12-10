import type { Category, Task } from '@oriane/domain'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useDataStore } from '@/stores/data'
import CategoriesSection from '../CategoriesSection.vue'

const category = (id: string, name: string, position: number): Category => ({
  id,
  name,
  color: 'lilas',
  position,
  updatedAt: '2026-12-01T00:00:00.000Z',
})

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }],
})

const mountSection = () => mount(CategoriesSection, { global: { plugins: [router] } })

describe('CategoriesSection', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('montre les catégories en cases à regarder, à côté du lien pour les gérer', () => {
    const data = useDataStore()
    data.categories = [category('c1', 'Examens', 0), category('c2', 'Stages', 1)]
    data.tasks = [{ id: 'a', categoryId: 'c1', status: 'todo', deletedAt: null } as Task]
    const w = mountSection()
    expect(w.text()).toContain('2 catégories')
    expect(w.findAll('.category-tile').map((t) => t.text())).toEqual([
      'Examens1 tâche active',
      'StagesAucune tâche active',
    ])
    expect(w.find('.category-tile').element.tagName).toBe('DIV')
    expect(w.find('button').exists()).toBe(false)
    const link = w.get('a.app-button')
    expect(link.text()).toBe('Gérer les catégories')
    expect(link.attributes('href')).toBe('/categories')
  })

  it('sans catégorie, garde le lien seul', () => {
    const w = mountSection()
    expect(w.text()).toContain('Aucune catégorie')
    expect(w.find('.category-tiles').exists()).toBe(false)
    expect(w.get('a.app-button').attributes('href')).toBe('/categories')
  })
})
