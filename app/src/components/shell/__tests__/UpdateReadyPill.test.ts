import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetAppUpdate, useAppUpdate } from '@/composables/useAppUpdate'
import type { AgendaDesktop } from '@/data/storage/desktop'
import UpdateReadyPill from '../UpdateReadyPill.vue'

enableAutoUnmount(afterEach)

function fakeBridge() {
  let ready: ((version: string) => void) | null = null
  const bridge = {
    appVersion: vi.fn(() => Promise.resolve('1.0.0')),
    onUpdateReady: vi.fn((cb: (version: string) => void) => {
      ready = cb
    }),
    restartToUpdate: vi.fn(() => Promise.resolve()),
  }
  return { bridge, announce: (v: string) => ready?.(v) }
}

describe('UpdateReadyPill', () => {
  afterEach(() => {
    resetAppUpdate()
    delete window.agendaDesktop
  })

  it('ne montre rien dans le navigateur', () => {
    expect(mount(UpdateReadyPill).html()).not.toContain('Nouvelle version')
  })

  it('apparaît une fois la version téléchargée et redémarre sur demande', async () => {
    const { bridge, announce } = fakeBridge()
    window.agendaDesktop = bridge as unknown as AgendaDesktop
    const wrapper = mount(UpdateReadyPill)
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    announce('1.0.1')
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('Nouvelle version prête')
    await wrapper.get('button').trigger('click')
    expect(bridge.restartToUpdate).toHaveBeenCalledOnce()
  })

  it('lit la version de l’application une seule fois', async () => {
    const { bridge } = fakeBridge()
    const bridgeApi = bridge as unknown as AgendaDesktop
    useAppUpdate(bridgeApi)
    const { appVersion } = useAppUpdate(bridgeApi)
    await flushPromises()
    expect(appVersion.value).toBe('1.0.0')
    expect(bridge.onUpdateReady).toHaveBeenCalledOnce()
  })
})
