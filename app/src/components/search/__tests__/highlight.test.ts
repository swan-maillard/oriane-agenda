import { describe, expect, it } from 'vitest'
import { excerpt, highlight } from '../highlight'

describe('highlight', () => {
  it('ne marque rien sans recherche', () => {
    expect(highlight('Relancer Marie', '  ')).toEqual([{ text: 'Relancer Marie', match: false }])
  })

  it('marque sans tenir compte de la casse ni des accents', () => {
    expect(highlight('Réunion de rentrée', 'REUNION')).toEqual([
      { text: 'Réunion', match: true },
      { text: ' de rentrée', match: false },
    ])
  })

  it('marque chaque mot et chaque occurrence', () => {
    const marked = highlight('note de note et de jury', 'note jury')
      .filter((s) => s.match)
      .map((s) => s.text)
    expect(marked).toEqual(['note', 'note', 'jury'])
  })

  it("garde le texte d'origine intact", () => {
    const text = 'Dossier « Bourses » à clôturer'
    expect(
      highlight(text, 'bourses')
        .map((s) => s.text)
        .join(''),
    ).toBe(text)
  })
})

describe('excerpt', () => {
  it('rend un texte court tel quel', () => {
    expect(excerpt('Un  texte\ncourt', 'texte')).toBe('Un texte court')
  })

  it('centre un texte long sur la première occurrence', () => {
    const text = `${'a '.repeat(100)}jury ${'b '.repeat(100)}`
    const out = excerpt(text, 'jury', 60)
    expect(out).toContain('jury')
    expect(out.startsWith('…')).toBe(true)
    expect(out.endsWith('…')).toBe(true)
  })
})
