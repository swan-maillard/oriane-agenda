import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, shallowRef, type ComputedRef } from 'vue'
import { mount } from '@vue/test-utils'
import { FIRST_ITEMS, useProgressiveList } from '../useProgressiveList'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

function setup(initial: number[]) {
  const source = shallowRef(initial)
  let shown!: ComputedRef<readonly number[]>
  const wrapper = mount(
    defineComponent({
      setup() {
        shown = useProgressiveList(source)
        return () => h('p')
      },
    }),
  )
  return { source, shown: () => shown.value, wrapper }
}

describe('useProgressiveList', () => {
  let frames: FrameRequestCallback[] = []
  const nextFrame = () => frames.shift()?.(0)

  beforeEach(() => {
    frames = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('setTimeout', (cb: () => void) => cb())
  })
  afterEach(() => vi.unstubAllGlobals())

  it('montre une liste courte en entier, sans attendre', () => {
    const { shown } = setup(range(10))
    expect(shown()).toHaveLength(10)
    expect(frames).toHaveLength(0)
  })

  it('montre le début tout de suite, puis le reste image après image', () => {
    const { shown } = setup(range(200))
    expect(shown()).toEqual(range(FIRST_ITEMS))
    while (frames.length) nextFrame()
    expect(shown()).toEqual(range(200))
  })

  it('garde ce qui est déjà montré quand la liste change', async () => {
    const { source, shown } = setup(range(200))
    while (frames.length) nextFrame()
    source.value = range(150)
    expect(shown()).toHaveLength(150)
    source.value = range(400)
    await Promise.resolve()
    expect(shown().length).toBeGreaterThanOrEqual(200)
    while (frames.length) nextFrame()
    expect(shown()).toHaveLength(400)
  })

  it('arrête de grandir une fois démonté', () => {
    const { shown, wrapper } = setup(range(500))
    wrapper.unmount()
    while (frames.length) nextFrame()
    expect(shown()).toHaveLength(FIRST_ITEMS)
  })
})
