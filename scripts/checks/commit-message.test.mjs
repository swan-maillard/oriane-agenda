import { describe, expect, it } from 'vitest'
import { checkCommitMessage } from './commit-message.mjs'

describe('checkCommitMessage', () => {
  it.each([
    'feat: ajoute le planning',
    'fix(app): corrige le report',
    'refactor(domain)!: renomme les créneaux',
    'chore: met à jour les dépendances\n\nCorps libre.',
  ])('accepte « %s »', (message) => {
    expect(checkCommitMessage(message)).toEqual([])
  })

  it.each([
    'ajoute le planning',
    'feature: x',
    'feat:sans espace',
    'feat(Scope): majuscule',
    'feat: ',
  ])('refuse « %s »', (message) => {
    expect(checkCommitMessage(message)).not.toEqual([])
  })

  it('refuse une première ligne de plus de 72 caractères', () => {
    expect(checkCommitMessage(`feat: ${'a'.repeat(70)}`)).toHaveLength(1)
  })

  it('accepte 72 caractères exactement', () => {
    expect(checkCommitMessage(`feat: ${'a'.repeat(66)}`)).toEqual([])
  })

  it('refuse Co-Authored-By', () => {
    expect(checkCommitMessage('feat: x\n\nCo-Authored-By: Quelqu’un <a@b.c>')).toHaveLength(1)
  })

  it('ignore les commentaires de git et les messages de fusion', () => {
    expect(checkCommitMessage('fix: x\n# commentaire')).toEqual([])
    expect(checkCommitMessage('Merge branch "a"')).toEqual([])
  })
})
