import { isAbsolute, relative, resolve, sep } from 'node:path'

export const MAX_BYTES = 20 * 1024 * 1024
export const APP_ORIGIN = 'app://agenda'
export const BACKUP_NAME = /^[\w.-]+\.json$/
export const DAILY_BACKUP = /^agenda-\d{4}-\d{2}-\d{2}(-\d{4})?\.json$/

export const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join('; ')

export function assertBackupName(name: unknown): string {
  if (typeof name !== 'string' || name.length > 120 || !BACKUP_NAME.test(name)) {
    throw new Error('Nom de fichier non valide')
  }
  return name
}

export function assertJsonText(text: unknown): string {
  if (typeof text !== 'string') throw new Error('Contenu non valide')
  if (Buffer.byteLength(text, 'utf8') > MAX_BYTES) throw new Error('Contenu trop volumineux')
  return text
}

/** Returns the URL when its scheme may be opened outside the app, else null. */
export function safeExternalUrl(url: unknown): URL | null {
  if (typeof url !== 'string' || url.length > 2048) return null
  try {
    const parsed = new URL(url)
    return ['https:', 'http:', 'mailto:'].includes(parsed.protocol) ? parsed : null
  } catch {
    return null
  }
}

export function isAppUrl(url: string): boolean {
  try {
    // `origin` is the string "null" for custom schemes in Node: compare the parts.
    const parsed = new URL(url)
    return parsed.protocol === 'app:' && parsed.host === 'agenda'
  } catch {
    return false
  }
}

/** Maps a request path to a file under `root`; null when it would escape the root. */
export function resolveInside(root: string, urlPath: string): string | null {
  let decoded: string
  try {
    decoded = decodeURIComponent(urlPath)
  } catch {
    return null
  }
  if (decoded.includes('\0')) return null
  const target = resolve(root, '.' + (decoded.startsWith('/') ? decoded : '/' + decoded))
  const rel = relative(root, target)
  if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) return null
  return target
}
