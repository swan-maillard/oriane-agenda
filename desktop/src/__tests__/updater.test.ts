import { describe, expect, it, vi } from 'vitest'
import {
  CHECK_INTERVAL_MS,
  FIRST_CHECK_DELAY_MS,
  createUpdates,
  isUpdateUrl,
  type UpdaterLike,
} from '../updater'

type Listener = (arg: unknown) => void

function setup(check: () => Promise<unknown> = () => Promise.resolve(null)) {
  const listeners = new Map<string, Listener>()
  const calls: string[] = []
  const updater = {
    autoDownload: false,
    autoInstallOnAppQuit: false,
    logger: null as unknown,
    on: (event: string, listener: Listener) => listeners.set(event, listener),
    checkForUpdates: vi.fn(check),
    quitAndInstall: vi.fn((silent?: boolean, run?: boolean) => {
      calls.push(`quitAndInstall:${silent}:${run}`)
    }),
  }
  const emit = (event: string, arg: unknown) => listeners.get(event)!(arg)
  const timers: Array<{ fn: () => void; ms: number; repeat: boolean }> = []
  const ready: string[] = []
  const log = vi.fn()
  const updates = createUpdates({
    updater: updater as unknown as UpdaterLike,
    notifyReady: (v) => ready.push(v),
    flush: async () => {
      calls.push('flush')
    },
    log,
    setTimeout: (fn, ms) => timers.push({ fn, ms, repeat: false }),
    setInterval: (fn, ms) => timers.push({ fn, ms, repeat: true }),
  })
  return { updater, emit, calls, timers, ready, log, updates }
}

describe('updater', () => {
  it('downloads by itself and installs on quit', () => {
    const { updater } = setup()
    expect(updater.autoDownload).toBe(true)
    expect(updater.autoInstallOnAppQuit).toBe(true)
  })

  it('checks 30 s after start, then every 6 h', () => {
    const { updater, timers, updates } = setup()
    updates.start()
    expect(updater.checkForUpdates).not.toHaveBeenCalled()
    expect(timers).toEqual([expect.objectContaining({ ms: FIRST_CHECK_DELAY_MS, repeat: false })])
    timers[0]!.fn()
    expect(updater.checkForUpdates).toHaveBeenCalledTimes(1)
    expect(timers[1]).toEqual(expect.objectContaining({ ms: CHECK_INTERVAL_MS, repeat: true }))
  })

  it('stays silent offline: the failure is only logged', async () => {
    const { timers, updates, ready, log, emit } = setup(() =>
      Promise.reject(new Error('net::ERR_INTERNET_DISCONNECTED')),
    )
    updates.start()
    timers[0]!.fn()
    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledWith(expect.stringContaining('ERR_INTERNET_DISCONNECTED')),
    )
    emit('error', new Error('net::ERR_NAME_NOT_RESOLVED'))
    expect(log).toHaveBeenCalledWith(expect.stringContaining('ERR_NAME_NOT_RESOLVED'))
    expect(ready).toEqual([])
  })

  it('tells the window once a version is downloaded', () => {
    const { emit, ready, updates } = setup()
    expect(updates.readyVersion()).toBeNull()
    emit('update-downloaded', { version: '1.0.1' })
    expect(ready).toEqual(['1.0.1'])
    expect(updates.readyVersion()).toBe('1.0.1')
  })

  it('saves before quitting to install, and only once a version is there', async () => {
    const { emit, calls, updates } = setup()
    await updates.restart()
    expect(calls).toEqual([])
    emit('update-downloaded', { version: '1.0.1' })
    await updates.restart()
    expect(calls).toEqual(['flush', 'quitAndInstall:true:true'])
  })
})

describe('isUpdateUrl', () => {
  it('lets only https GitHub release hosts through', () => {
    expect(isUpdateUrl('https://github.com/swan-maillard/oriane-agenda/releases.atom')).toBe(true)
    expect(isUpdateUrl('https://release-assets.githubusercontent.com/x')).toBe(true)
    expect(isUpdateUrl('https://objects.githubusercontent.com/x')).toBe(true)
    expect(isUpdateUrl('http://github.com/x')).toBe(false)
    expect(isUpdateUrl('https://github.com.evil.example/x')).toBe(false)
    expect(isUpdateUrl('https://example.com/latest.yml')).toBe(false)
    expect(isUpdateUrl('not a url')).toBe(false)
  })
})
