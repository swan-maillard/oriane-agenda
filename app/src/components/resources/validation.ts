import type { MessageTemplate, ResourceLink } from '@oriane/domain'

export type Field = 'name' | 'url' | 'title' | 'body'
export type Errors = Partial<Record<Field, string>>

/** The address a person types: « https:// » is added when missing; only http(s) is accepted. */
export function normalizeUrl(raw: string): string | null {
  const text = raw.trim()
  if (text === '' || /\s/.test(text)) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.hostname.includes('.') || url.hostname === 'localhost' ? url.href : null
  } catch {
    return null
  }
}

export function validateLink(input: { name: string; url: string }): Errors {
  const errors: Errors = {}
  if (input.name.trim() === '') errors.name = 'Donnez un nom au lien.'
  else if (input.name.trim().length > 120)
    errors.name = 'Le nom ne peut pas dépasser 120 caractères.'
  if (input.url.trim() === '') errors.url = "Saisissez l'adresse du lien."
  else if (normalizeUrl(input.url) === null) {
    errors.url = "Cette adresse n'est pas valide. Exemple : https://intranet.univ.fr"
  }
  return errors
}

export function validateTemplate(input: { title: string; body: string }): Errors {
  const errors: Errors = {}
  if (input.title.trim() === '') errors.title = 'Donnez un titre au message.'
  else if (input.title.trim().length > 120) {
    errors.title = 'Le titre ne peut pas dépasser 120 caractères.'
  }
  if (input.body.trim() === '') errors.body = 'Écrivez le contenu du message.'
  return errors
}

type Ordered = Pick<ResourceLink | MessageTemplate, 'id' | 'position' | 'favorite'>

/** Favourites first, then the chosen order. */
/** One muted line under a folded message: its subject, else the first line of its text. */
export function templatePreview(t: { subject: string; body: string }): string {
  if (t.subject.trim() !== '') return t.subject.trim()
  return (
    t.body
      .split('\n')
      .find((line) => line.trim() !== '')
      ?.trim() ?? ''
  )
}

/** Pinned items first, then the others, each in their saved order. */
export function splitPinned<T extends Ordered>(items: readonly T[]): { pinned: T[]; others: T[] } {
  const sorted = sortItems(items)
  return { pinned: sorted.filter((i) => i.favorite), others: sorted.filter((i) => !i.favorite) }
}

export function sortItems<T extends Ordered>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) =>
      Number(b.favorite) - Number(a.favorite) ||
      a.position - b.position ||
      a.id.localeCompare(b.id),
  )
}

/** The two items whose positions to swap to move `id` by `step` inside its favourite group. */
export function swapTarget<T extends Ordered>(
  items: readonly T[],
  id: string,
  step: -1 | 1,
): [T, T] | null {
  const sorted = sortItems(items)
  const index = sorted.findIndex((i) => i.id === id)
  const here = sorted[index]
  const other = sorted[index + step]
  if (!here || !other || here.favorite !== other.favorite) return null
  return [here, other]
}
