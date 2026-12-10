import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import DateField from '../DateField.vue'
import { addMonths, monthGrid } from '../calendarDates'

const mountField = (value: string | null = '2026-12-10') =>
  mount(DateField, {
    props: {
      label: 'Date prévue',
      today: '2026-12-10',
      modelValue: value,
      'onUpdate:modelValue': () => undefined,
    },
    attachTo: document.body,
  })

const focusedDate = () => (document.activeElement as HTMLElement | null)?.dataset.date

afterEach(() => {
  document.body.innerHTML = ''
})

describe('calendarDates', () => {
  it('commence la grille un lundi et couvre tout le mois', () => {
    const weeks = monthGrid('2026-12-10')
    expect(weeks[0]?.[0]).toBe('2026-11-30')
    expect(weeks.at(-1)?.at(-1)).toBe('2027-01-03')
  })

  it('ramène le 31 au dernier jour du mois suivant', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
  })
})

describe('DateField', () => {
  it('ouvre le calendrier au clic, le focus sur la date choisie', async () => {
    const wrapper = mountField()
    await wrapper.get('button[aria-haspopup="dialog"]').trigger('click')
    await new Promise((r) => setTimeout(r))
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(focusedDate()).toBe('2026-12-10')
    expect(wrapper.get('[aria-current="date"]').attributes('data-date')).toBe('2026-12-10')
  })

  it('se déplace au clavier selon le motif ARIA', async () => {
    const wrapper = mountField()
    await wrapper.get('button[aria-haspopup="dialog"]').trigger('click')
    await new Promise((r) => setTimeout(r))
    const press = async (key: string, shiftKey = false) => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }),
      )
      await new Promise((r) => setTimeout(r))
    }
    await press('ArrowRight')
    expect(focusedDate()).toBe('2026-12-11')
    await press('ArrowDown')
    expect(focusedDate()).toBe('2026-12-18')
    await press('Home')
    expect(focusedDate()).toBe('2026-12-14')
    await press('End')
    expect(focusedDate()).toBe('2026-12-20')
    await press('PageDown')
    expect(focusedDate()).toBe('2027-01-20')
    await press('PageUp', true)
    expect(focusedDate()).toBe('2026-01-20')
  })

  it('rend la date choisie au format YYYY-MM-DD et referme', async () => {
    const wrapper = mountField(null)
    await wrapper.get('button[aria-haspopup="dialog"]').trigger('click')
    await wrapper.get('[data-date="2026-12-17"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['2026-12-17'])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('Échap referme sans changer la valeur', async () => {
    const wrapper = mountField()
    await wrapper.get('button[aria-haspopup="dialog"]').trigger('click')
    await wrapper.get('[data-date="2026-12-10"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('efface la date', async () => {
    const wrapper = mountField()
    await wrapper.get('button[aria-label="Effacer la date"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([null])
  })
})
