import type { Category, Task } from '@oriane/domain'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatch } from '@/data/commands'
import { useDataStore } from '@/stores/data'
import CategoryManager from '../CategoryManager.vue'

vi.mock('@/data/commands', () => ({ dispatch: vi.fn() }))

const category = (id: string, name: string, position: number): Category => ({
  id,
  name,
  color: 'lilas',
  position,
  updatedAt: '2026-12-01T00:00:00.000Z',
})

const task = (id: string, categoryId: string | null): Task =>
  ({ id, categoryId, status: 'todo', deletedAt: null }) as Task

describe('CategoryManager', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(dispatch).mockClear()
    const data = useDataStore()
    data.categories = [category('c1', 'Examens', 0), category('c2', 'Stages', 1)]
    data.tasks = [task('a', 'c1'), task('b', 'c1'), task('c', 'c1'), task('d', null)]
  })

  it('demande confirmation en disant combien de tâches passent sans catégorie', async () => {
    const wrapper = mount(CategoryManager, { attachTo: document.body })
    await wrapper.get('button[aria-label="Actions : Examens"]').trigger('click')
    await wrapper
      .findAll('[role="menuitem"]')
      .find((i) => i.text() === 'Supprimer')
      ?.trigger('click')
    expect(wrapper.text()).toContain('3 tâches passeront sans catégorie')
    expect(dispatch).not.toHaveBeenCalled()
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Supprimer la catégorie')
      ?.trigger('click')
    expect(dispatch).toHaveBeenCalledWith('category.delete', { id: 'c1' })
  })

  it('crée une catégorie avec une couleur non encore utilisée', async () => {
    const wrapper = mount(CategoryManager, { attachTo: document.body })
    await wrapper.get('input').setValue('Colloques')
    await wrapper.get('form').trigger('submit')
    const [type, payload] = vi.mocked(dispatch).mock.calls[0] as [string, { category: Category }]
    expect(type).toBe('category.upsert')
    expect(payload.category.name).toBe('Colloques')
    expect(payload.category.color).toBe('rose-petale')
    expect(payload.category.position).toBe(2)
  })

  it('refuse un nom déjà pris', async () => {
    const wrapper = mount(CategoryManager, { attachTo: document.body })
    await wrapper.get('input').setValue('examens')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('Ce nom existe déjà.')
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('descend une catégorie en envoyant le nouvel ordre', async () => {
    const wrapper = mount(CategoryManager, { attachTo: document.body })
    await wrapper.get('button[aria-label="Actions : Examens"]').trigger('click')
    await wrapper
      .findAll('[role="menuitem"]')
      .find((i) => i.text() === 'Descendre')
      ?.trigger('click')
    expect(dispatch).toHaveBeenCalledWith('category.reorder', { ids: ['c2', 'c1'] })
  })
})
