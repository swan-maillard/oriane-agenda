import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import DialogSheet from '../DialogSheet.vue'

const Host = defineComponent({
  components: { DialogSheet },
  setup: () => ({ open: ref(false) }),
  template: `
    <button id="opener" @click="open = true">Ouvrir</button>
    <DialogSheet v-model:open="open" title="Nouvelle tâche">
      <input id="first" aria-label="Nom" />
      <button id="last">Créer</button>
    </DialogSheet>`,
})

const tick = async () => {
  await nextTick()
  await nextTick()
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('DialogSheet', () => {
  it('se nomme par son titre, prend le focus et le rend en fermant par Échap', async () => {
    const wrapper = mount(Host, { attachTo: document.body })
    const opener = document.getElementById('opener') as HTMLButtonElement
    opener.focus()
    await wrapper.get('#opener').trigger('click')
    await tick()
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    const title = document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')
    expect(title?.textContent).toBe('Nouvelle tâche')
    expect(document.activeElement?.id).toBe('first')
    expect(document.body.style.overflow).toBe('hidden')

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await tick()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(opener)
    expect(document.body.style.overflow).toBe('')
  })

  it('garde Tab dans la fenêtre', async () => {
    const wrapper = mount(Host, { attachTo: document.body })
    await wrapper.get('#opener').trigger('click')
    await tick()
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement
    ;(document.getElementById('last') as HTMLElement).focus()
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Fermer')
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
    )
    expect(document.activeElement?.id).toBe('last')
  })
})
