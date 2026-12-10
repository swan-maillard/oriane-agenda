import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SlotToggle from '../SlotToggle.vue'

describe('SlotToggle', () => {
  it('garde un libellé simple, sans compte, pour un moment vide', () => {
    const wrapper = mount(SlotToggle, { props: { label: 'Matin', expanded: true, count: 0 } })
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('svg').exists()).toBe(false)
    expect(wrapper.text()).toBe('Matin')
  })
})
