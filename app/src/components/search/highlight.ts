import { normalizeText } from '@oriane/domain'

export interface Segment {
  text: string
  match: boolean
}

/** Splits `text` around every occurrence of a query word, ignoring case and accents. */
export function highlight(text: string, query: string): Segment[] {
  const words = normalizeText(query).split(' ').filter(Boolean)
  if (words.length === 0 || text === '') return [{ text, match: false }]

  // `origin[k]` is the index in `text` of the character that produced folded[k].
  let folded = ''
  const origin: number[] = []
  let i = 0
  for (const ch of text) {
    const f = ch
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
    for (let k = 0; k < f.length; k++) origin.push(i)
    folded += f
    i += ch.length
  }

  const marked = new Array<boolean>(text.length).fill(false)
  for (const word of words) {
    for (let at = folded.indexOf(word); at !== -1; at = folded.indexOf(word, at + 1)) {
      const start = origin[at] as number
      const end = (origin[at + word.length - 1] as number) + 1
      for (let p = start; p < end; p++) marked[p] = true
    }
  }

  const out: Segment[] = []
  for (let p = 0; p < text.length; p++) {
    const match = marked[p] as boolean
    const last = out[out.length - 1]
    if (last && last.match === match) last.text += text[p]
    else out.push({ text: text[p] as string, match })
  }
  return out
}

/** A short passage of `text` around the first match, for a result's description line. */
export function excerpt(text: string, query: string, length = 140): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= length) return flat
  const segments = highlight(flat, query)
  const first = segments.findIndex((s) => s.match)
  if (first <= 0) return `${flat.slice(0, length).trimEnd()}…`
  const before = segments.slice(0, first).reduce((n, s) => n + s.text.length, 0)
  const start = Math.max(0, Math.min(before - 30, flat.length - length))
  const end = start + length
  return `${start > 0 ? '…' : ''}${flat.slice(start, end).trim()}${end < flat.length ? '…' : ''}`
}
