import { beforeEach, describe, expect, it, vi } from 'vitest'

const invoke = vi.fn()
const handlers = new Map<string, (event: { payload: unknown }) => void>()
vi.mock('@tauri-apps/api/core', () => ({ invoke, isTauri: () => true }))
vi.mock('@tauri-apps/api/event', () => ({
  listen: (name: string, handler: (event: { payload: unknown }) => void) => {
    handlers.set(name, handler)
    return Promise.resolve(() => undefined)
  },
}))

const { desktopBridge, tauriBridge } = await import('../storage/tauri')
const flush = () => new Promise((done) => setTimeout(done, 0))

describe('pont Tauri', () => {
  beforeEach(() => {
    invoke.mockReset()
    handlers.clear()
    delete window.agendaDesktop
  })

  it('appelle les commandes Rust avec leurs arguments nommés', async () => {
    invoke.mockResolvedValue(undefined)
    const bridge = tauriBridge()
    await bridge.writeData('{}')
    await bridge.writeBackup('a.json', '{}')
    expect(invoke).toHaveBeenNthCalledWith(1, 'write_data', { json: '{}' })
    expect(invoke).toHaveBeenNthCalledWith(2, 'write_backup', { name: 'a.json', json: '{}' })
  })

  it('répond à la demande de fermeture une fois la dernière écriture finie', async () => {
    invoke.mockResolvedValue(undefined)
    const cb = vi.fn(() => Promise.resolve())
    tauriBridge().onBeforeQuit(cb)
    await flush()
    expect(invoke).toHaveBeenCalledWith('before_quit_register')
    handlers.get('agenda:before-quit-request')?.({ payload: null })
    await flush()
    expect(cb).toHaveBeenCalled()
    expect(invoke).toHaveBeenLastCalledWith('before_quit_done')
  })

  it('signale une version déjà téléchargée avant l’écoute, puis les suivantes', async () => {
    invoke.mockResolvedValue('1.2.0')
    const cb = vi.fn()
    tauriBridge().onUpdateReady(cb)
    await flush()
    expect(cb).toHaveBeenCalledWith('1.2.0')
    handlers.get('agenda:update-ready')?.({ payload: '1.3.0' })
    expect(cb).toHaveBeenLastCalledWith('1.3.0')
  })

  it('crée le pont une seule fois', () => {
    const first = desktopBridge()
    expect(first).toBeDefined()
    expect(desktopBridge()).toBe(first)
  })
})
