import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import PopoverMenu from '../PopoverMenu.vue'

const items = [
  { id: 'open', label: 'Ouvrir la fiche' },
  { id: 'postpone', label: 'Reporter' },
  { id: 'trash', label: 'Mettre à la corbeille' },
]

const active = () => document.activeElement?.textContent?.trim()

afterEach(() => {
  document.body.innerHTML = ''
})

describe('PopoverMenu', () => {
  it('ouvre sur la flèche bas et parcourt les entrées en boucle', async () => {
    const wrapper = mount(PopoverMenu, {
      props: { label: 'Actions', items },
      attachTo: document.body,
    })
    const trigger = wrapper.get('button[aria-haspopup="menu"]')
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(active()).toBe('Ouvrir la fiche')
    const menu = wrapper.get('[role="menu"]')
    await menu.trigger('keydown', { key: 'ArrowUp' })
    expect(active()).toBe('Mettre à la corbeille')
    await menu.trigger('keydown', { key: 'ArrowDown' })
    expect(active()).toBe('Ouvrir la fiche')
    await menu.trigger('keydown', { key: 'End' })
    expect(active()).toBe('Mettre à la corbeille')
  })

  it('flèche haut ouvre sur la dernière entrée ; Échap referme et rend le focus', async () => {
    const wrapper = mount(PopoverMenu, {
      props: { label: 'Actions', items },
      attachTo: document.body,
    })
    const trigger = wrapper.get('button[aria-haspopup="menu"]')
    await trigger.trigger('keydown', { key: 'ArrowUp' })
    await nextTick()
    expect(active()).toBe('Mettre à la corbeille')
    await wrapper.get('[role="menu"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('émet l’entrée choisie', async () => {
    const wrapper = mount(PopoverMenu, {
      props: { label: 'Actions', items },
      attachTo: document.body,
    })
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click')
    await wrapper.findAll('[role="menuitem"]')[1]?.trigger('click')
    expect(wrapper.emitted('select')?.[0]).toEqual(['postpone'])
  })
})
