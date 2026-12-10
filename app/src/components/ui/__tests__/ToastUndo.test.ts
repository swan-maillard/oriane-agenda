import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import ToastRegion from '../ToastRegion.vue'
import { useToasts } from '../useToasts'

enableAutoUnmount(afterEach)

describe('ToastUndo', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    useToasts().toasts.splice(0)
  })

  it('reste au moins 8 s, même si une durée plus courte est demandée', async () => {
    const wrapper = mount(ToastRegion)
    useToasts().push({ message: 'Tâche terminée', duration: 2000 })
    await nextTick()
    expect(wrapper.get('[role="status"]').text()).toContain('Tâche terminée')
    vi.advanceTimersByTime(7900)
    await nextTick()
    expect(wrapper.text()).toContain('Tâche terminée')
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(wrapper.text()).not.toContain('Tâche terminée')
  })

  it('se met en pause au survol et au focus', async () => {
    const wrapper = mount(ToastRegion)
    useToasts().push({ message: 'Tâche terminée' })
    await nextTick()
    vi.advanceTimersByTime(5000)
    await wrapper.get('.toast-undo').trigger('mouseenter')
    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(wrapper.text()).toContain('Tâche terminée')
    await wrapper.get('.toast-undo').trigger('focusin')
    await wrapper.get('.toast-undo').trigger('mouseleave')
    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(wrapper.text()).toContain('Tâche terminée')
    await wrapper.get('.toast-undo').trigger('focusout')
    vi.advanceTimersByTime(3100)
    await nextTick()
    expect(wrapper.text()).not.toContain('Tâche terminée')
  })

  it('« Annuler » lance l’action et ferme le bandeau sans voler le focus', async () => {
    const onAction = vi.fn()
    const wrapper = mount(ToastRegion, { attachTo: document.body })
    const before = document.activeElement
    useToasts().push({ message: 'Tâche terminée', onAction })
    await nextTick()
    expect(document.activeElement).toBe(before)
    await wrapper.get('button').trigger('click')
    expect(onAction).toHaveBeenCalledOnce()
    expect(wrapper.text()).not.toContain('Tâche terminée')
    wrapper.unmount()
  })
})
