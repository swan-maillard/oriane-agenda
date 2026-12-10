import { beforeEach, describe, expect, it, vi } from 'vitest'
import { channels, type AgendaDesktop } from '../contract'

const state = vi.hoisted(() => ({
  listeners: new Map<string, (...args: unknown[]) => void>(),
  api: null as AgendaDesktop | null,
}))
const ipc = vi.hoisted(() => ({
  on: (channel: string, fn: (...args: unknown[]) => void) => state.listeners.set(channel, fn),
  send: vi.fn(),
  invoke: vi.fn(() => Promise.resolve('1.0.0')),
}))

vi.mock('electron', () => ({
  ipcRenderer: ipc,
  contextBridge: {
    exposeInMainWorld: (_name: string, value: AgendaDesktop) => {
      state.api = value
    },
  },
}))

describe('preload, updates', () => {
  beforeEach(async () => {
    vi.resetModules()
    state.listeners.clear()
    ipc.send.mockClear()
    ipc.invoke.mockClear()
    await import('../preload')
  })

  it('registers, then forwards only the version number', () => {
    const cb = vi.fn()
    state.api!.onUpdateReady(cb)
    expect(ipc.send).toHaveBeenCalledWith(channels.updateRegister)
    const ready = state.listeners.get(channels.updateReady)!
    ready({ sender: 'event' }, '1.0.1')
    ready({}, { not: 'a version' })
    expect(cb.mock.calls).toEqual([['1.0.1']])
  })

  it('asks main to restart, and for the version', async () => {
    await state.api!.restartToUpdate()
    expect(ipc.invoke).toHaveBeenCalledWith(channels.restartToUpdate)
    await expect(state.api!.appVersion()).resolves.toBe('1.0.0')
    expect(ipc.invoke).toHaveBeenCalledWith(channels.appVersion)
  })
})
