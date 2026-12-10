import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { colorKeyFor } from '@/styles/palette'
import TaskCard from '../TaskCard.vue'

const LONG = 'Relancer les enseignants pour les notes du semestre et préparer le jury de diplôme'

const mountCard = (props: Record<string, unknown> = {}, options: { attachTo?: Element } = {}) =>
  mount(TaskCard, {
    props: { title: LONG, status: 'todo', priority: 'urgent', colorKey: 'lilas', ...props },
    ...options,
  })

describe('TaskCard', () => {
  it('donne le titre entier en nom accessible de la case et de sa coche', () => {
    const wrapper = mountCard()
    expect(wrapper.get('.task-card__open').text()).toBe(LONG)
    expect(wrapper.get('input[type="checkbox"]').attributes('aria-label')).toBe(
      `Terminer : ${LONG}`,
    )
    expect(wrapper.text()).toContain('Priorité urgente')
  })

  it('émet open, complete, postpone et follow', async () => {
    const wrapper = mountCard()
    await wrapper.get('.task-card__open').trigger('click')
    await wrapper.get('input[type="checkbox"]').setValue(true)
    await wrapper.get('button[aria-label="Reporter"]').trigger('click')
    await wrapper.get('button[aria-label="Suivre"]').trigger('click')
    expect(wrapper.emitted('open')).toHaveLength(1)
    expect(wrapper.emitted('complete')?.[0]).toEqual([true])
    expect(wrapper.emitted('postpone')).toHaveLength(1)
    expect(wrapper.emitted('follow')).toHaveLength(1)
  })

  it('propose « Relance effectuée » pour un suivi, par bouton et par menu', async () => {
    const wrapper = mountCard({ status: 'follow' })
    expect(wrapper.find('button[aria-label="Suivre"]').exists()).toBe(false)
    await wrapper.get('button[aria-label="Relance effectuée"]').trigger('click')
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click')
    const items = wrapper.findAll('[role="menuitem"]')
    expect(items.map((i) => i.text())).toEqual(['Ouvrir la fiche', 'Reporter', 'Relance effectuée'])
    await items[2]?.trigger('click')
    expect(wrapper.emitted('reminder')).toHaveLength(2)
  })

  it('signale une date limite dépassée par un contour et un texte, dans tous les modes', () => {
    const wrapper = mountCard({ dueState: 'overdue' })
    expect(wrapper.classes()).toContain('task-card--overdue')
    expect(wrapper.text()).toContain('Date limite dépassée')
  })

  it('ne dessine la priorité que pour urgente et faible, et la cache dans un groupe de priorité', () => {
    const moderate = mountCard({ priority: 'moderate' })
    expect(moderate.find('.priority-mark').exists()).toBe(false)
    expect(moderate.text()).toContain('Priorité modérée')
    expect(mountCard({ priority: 'low' }).find('.priority-mark').exists()).toBe(true)
    const grouped = mountCard({ hidePriority: true })
    expect(grouped.find('.priority-mark').exists()).toBe(false)
    expect(grouped.text()).not.toContain('Priorité')
  })

  it('dit « En retard » pour une tâche prévue plus tôt, en texte et pas seulement en couleur', () => {
    expect(mountCard({ carriedFrom: 'mardi' }).text()).toContain('En retard · prévue mardi')
    expect(mountCard({ carriedFrom: 'mardi', status: 'done' }).text()).not.toContain('En retard')
  })

  it('cache « Suivi », garde une tâche terminée lisible et montre son heure si demandé', () => {
    expect(mountCard({ status: 'follow', hideFollowChip: true }).text()).not.toContain('Suivi')
    const done = mountCard({ status: 'done', plainDone: true, completedLabel: 'Terminée à 9 h' })
    expect(done.classes()).not.toContain('task-card--done')
    expect(done.text()).toContain('Terminée à 9 h')
  })

  it('offre Rouvrir en action rapide sur une tâche terminée, sans Reporter', async () => {
    const done = mountCard({ status: 'done' })
    const quick = done.findAll('.task-card__quick').map((b) => b.attributes('aria-label'))
    expect(quick).toEqual(['Rouvrir'])
    await done.get('.task-card__quick').trigger('click')
    expect(done.emitted('complete')?.[0]).toEqual([false])
  })

  it('offre Reporter et Relance effectuée en actions rapides sur un suivi', () => {
    const quick = mountCard({ status: 'follow' })
      .findAll('.task-card__quick')
      .map((b) => b.attributes('aria-label'))
    expect(quick).toEqual(['Reporter', 'Relance effectuée'])
  })

  it('émet more pour une entrée ajoutée au menu', async () => {
    const wrapper = mountCard({ moreItems: [{ id: 'duplicate', label: 'Dupliquer' }] })
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click')
    await flushPromises()
    await wrapper.findAll('[role="menuitem"]').at(-1)?.trigger('click')
    expect(wrapper.emitted('more')?.[0]).toEqual(['duplicate'])
  })
})

describe('colorKeyFor', () => {
  const task = { status: 'follow', priority: 'low', categoryColor: 'bleu-ciel' } as const
  it('suit le mode de coloration choisi', () => {
    expect(colorKeyFor('category', task)).toBe('bleu-ciel')
    expect(colorKeyFor('priority', task)).toBe('vert-menthe')
    expect(colorKeyFor('status', task)).toBe('lilas')
    expect(colorKeyFor('category', { ...task, categoryColor: null })).toBe('neutre')
  })

  describe('actions montées au premier survol ou focus', () => {
    afterEach(() => vi.unstubAllGlobals())

    const real = (w: ReturnType<typeof mountCard>) => w.findAll('.task-card__actions .icon-button')
    const names = (w: ReturnType<typeof mountCard>) =>
      w.findAll('.task-card__actions button').map((b) => b.attributes('aria-label'))

    it('garde au repos des boutons simples, mêmes noms et même ordre', () => {
      const wrapper = mountCard()
      expect(real(wrapper)).toHaveLength(0)
      expect(names(wrapper)).toEqual(['Reporter', 'Suivre', `Actions : ${LONG}`])
      expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('false')
    })

    it('monte les actions au survol et les garde ensuite', async () => {
      const wrapper = mountCard()
      await wrapper.trigger('pointerenter')
      expect(real(wrapper)).toHaveLength(2)
      expect(wrapper.find('.popover-menu').exists()).toBe(true)
      await wrapper.trigger('pointerleave')
      expect(real(wrapper)).toHaveLength(2)
    })

    it('rend le focus au vrai bouton quand la tabulation arrive sur un bouton simple', async () => {
      const wrapper = mountCard({}, { attachTo: document.body })
      const stub = wrapper.get<HTMLButtonElement>('button[aria-haspopup="menu"]')
      stub.element.focus()
      await flushPromises()
      expect(real(wrapper)).toHaveLength(2)
      expect(document.activeElement).toBe(wrapper.get('.popover-menu__trigger').element)
      expect(names(wrapper)).toEqual(['Reporter', 'Suivre', `Actions : ${LONG}`])
      wrapper.unmount()
    })

    it('monte les actions dès le focus de la case à cocher', async () => {
      const wrapper = mountCard({}, { attachTo: document.body })
      wrapper.get<HTMLInputElement>('input[type="checkbox"]').element.focus()
      await flushPromises()
      expect(real(wrapper)).toHaveLength(2)
      expect(document.activeElement).toBe(wrapper.get('input[type="checkbox"]').element)
      wrapper.unmount()
    })

    it('les monte tout de suite sur un écran tactile', () => {
      vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(hover: none)' }))
      expect(real(mountCard())).toHaveLength(2)
    })
  })
})
