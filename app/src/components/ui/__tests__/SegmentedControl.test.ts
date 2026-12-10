import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import SegmentedControl from '../SegmentedControl.vue'

describe('SegmentedControl', () => {
  it('se comporte en groupe radio : flèches et Début/Fin choisissent et déplacent le focus', async () => {
    const wrapper = mount(SegmentedControl, {
      props: {
        label: 'Priorité',
        modelValue: 'moderate',
        'onUpdate:modelValue': (value: string) => wrapper.setProps({ modelValue: value }),
        options: [
          { value: 'urgent', label: 'Urgente' },
          { value: 'moderate', label: 'Modérée' },
          { value: 'low', label: 'Faible' },
        ],
      },
      attachTo: document.body,
    })
    const group = wrapper.get('[role="radiogroup"]')
    expect(
      document.getElementById(group.attributes('aria-labelledby') ?? '')?.textContent?.trim(),
    ).toBe('Priorité')
    const radios = () => wrapper.findAll('[role="radio"]')
    expect(radios().map((r) => r.attributes('tabindex'))).toEqual(['-1', '0', '-1'])

    await radios()[1]?.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    expect(wrapper.props('modelValue')).toBe('low')
    expect(document.activeElement?.textContent?.trim()).toBe('Faible')

    await radios()[2]?.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.props('modelValue')).toBe('urgent')

    await radios()[0]?.trigger('keydown', { key: 'End' })
    expect(wrapper.props('modelValue')).toBe('low')
    expect(radios()[2]?.attributes('aria-checked')).toBe('true')
    wrapper.unmount()
  })
})
