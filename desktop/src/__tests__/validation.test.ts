import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CSP, isAppUrl, resolveInside, safeExternalUrl } from '../validation'
import { clampZoom, sanitizeState } from '../window-state'

describe('safeExternalUrl', () => {
  it.each(['https://example.com/a', 'http://example.com', 'mailto:a@b.fr'])('accepts %s', (url) => {
    expect(safeExternalUrl(url)).not.toBeNull()
  })
  it.each([
    'file:///C:/x',
    'smb://host/share',
    'ms-msdt:/id',
    'javascript:alert(1)',
    'nope',
    12,
    '',
  ])('rejects %j', (url) => {
    expect(safeExternalUrl(url)).toBeNull()
  })
})

describe('isAppUrl', () => {
  it('accepts only the app origin', () => {
    expect(isAppUrl('app://agenda/index.html')).toBe(true)
    expect(isAppUrl('app://autre/index.html')).toBe(false)
    expect(isAppUrl('https://agenda/')).toBe(false)
    expect(isAppUrl('')).toBe(false)
  })
})

describe('resolveInside', () => {
  const root = join(process.cwd(), 'renderer')
  it('maps a path under the root', () => {
    expect(resolveInside(root, '/assets/a.js')).toBe(join(root, 'assets', 'a.js'))
  })
  it.each([
    '/../secret',
    '/%2e%2e/secret',
    '/a/../../secret',
    '/%2e%2e%2fsecret',
    '/a%00b',
    '/%E0%A4%A',
  ])('rejects %s', (path) => {
    expect(resolveInside(root, path)).toBeNull()
  })
})

describe('CSP', () => {
  it('has no unsafe source and no remote origin', () => {
    expect(CSP).not.toMatch(/unsafe|https?:|\*/)
    expect(CSP).toContain("script-src 'self'")
  })
})

describe('sanitizeState', () => {
  const screens = [{ x: 0, y: 0, width: 1920, height: 1040 }]
  it('defaults when nothing valid was saved', () => {
    expect(sanitizeState(null, screens)).toEqual({
      width: 1200,
      height: 800,
      maximized: false,
      zoom: 1,
    })
  })
  it('keeps a position that is visible', () => {
    expect(sanitizeState({ x: 100, y: 50, width: 900, height: 700 }, screens)).toMatchObject({
      x: 100,
      y: 50,
    })
  })
  it('drops a position on a display that is gone', () => {
    const state = sanitizeState({ x: 4000, y: 10, width: 900, height: 700 }, screens)
    expect(state.x).toBeUndefined()
  })
  it('enforces the minimum size and clamps the zoom', () => {
    const state = sanitizeState({ width: 10, height: 10, zoom: 9, maximized: true }, screens)
    expect(state).toMatchObject({ width: 360, height: 560, zoom: 2, maximized: true })
    expect(clampZoom(0.1)).toBe(0.8)
  })
})
