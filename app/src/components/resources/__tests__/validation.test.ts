import { describe, expect, it } from 'vitest'
import {
  normalizeUrl,
  sortItems,
  splitPinned,
  swapTarget,
  templatePreview,
  validateLink,
  validateTemplate,
} from '../validation'

describe('templatePreview', () => {
  it('montre l’objet, sinon la première ligne non vide du message', () => {
    expect(templatePreview({ subject: ' Notes manquantes ', body: 'Bonjour' })).toBe(
      'Notes manquantes',
    )
    expect(templatePreview({ subject: '', body: '\n  Bonjour,\nMerci' })).toBe('Bonjour,')
    expect(templatePreview({ subject: '', body: '' })).toBe('')
  })
})

describe('splitPinned', () => {
  it('sépare les épinglés des autres, chacun dans son ordre', () => {
    const it3 = (id: string, position: number, favorite = false) => ({ id, position, favorite })
    const { pinned, others } = splitPinned([it3('a', 2), it3('b', 1, true), it3('c', 0)])
    expect(pinned.map((i) => i.id)).toEqual(['b'])
    expect(others.map((i) => i.id)).toEqual(['c', 'a'])
  })
})

const item = (id: string, position: number, favorite = false) => ({ id, position, favorite })

describe('normalizeUrl', () => {
  it('ajoute https:// et refuse ce qui n’est pas une adresse web', () => {
    expect(normalizeUrl('intranet.univ.fr/notes')).toBe('https://intranet.univ.fr/notes')
    expect(normalizeUrl('http://exemple.fr')).toBe('http://exemple.fr/')
    expect(normalizeUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeUrl('deux mots.fr')).toBeNull()
    expect(normalizeUrl('')).toBeNull()
    expect(normalizeUrl('abc')).toBeNull()
  })
})

describe('validateLink et validateTemplate', () => {
  it('demande un nom et une adresse valides', () => {
    expect(validateLink({ name: ' ', url: '' })).toEqual({
      name: 'Donnez un nom au lien.',
      url: "Saisissez l'adresse du lien.",
    })
    expect(validateLink({ name: 'Intranet', url: 'intranet.univ.fr' })).toEqual({})
    expect(validateLink({ name: 'x', url: 'nimporte quoi' }).url).toContain('pas valide')
  })
  it('demande un titre et un contenu', () => {
    expect(Object.keys(validateTemplate({ title: '', body: ' ' }))).toEqual(['title', 'body'])
    expect(validateTemplate({ title: 'Relance', body: 'Bonjour' })).toEqual({})
  })
})

describe('sortItems et swapTarget', () => {
  const items = [item('a', 0), item('b', 1, true), item('c', 2), item('d', 3, true)]
  it('met les favoris en premier puis suit la position', () => {
    expect(sortItems(items).map((i) => i.id)).toEqual(['b', 'd', 'a', 'c'])
  })
  it('échange avec le voisin du même groupe seulement', () => {
    expect(swapTarget(items, 'd', -1)?.map((i) => i.id)).toEqual(['d', 'b'])
    expect(swapTarget(items, 'a', -1)).toBeNull()
    expect(swapTarget(items, 'c', 1)).toBeNull()
    expect(swapTarget(items, 'zz', 1)).toBeNull()
  })
})
