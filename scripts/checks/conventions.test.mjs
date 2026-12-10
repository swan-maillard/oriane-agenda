import { describe, expect, it } from 'vitest'
import { checkFile } from './conventions.mjs'

const yes = () => true
const no = () => false

describe('couleurs brutes', () => {
  it('refuse #hex, rgb( et hsl( dans app/src', () => {
    const css = 'a { color: #fff; background: rgba(0,0,0,.5); border-color: hsl(1 2% 3%); }'
    expect(checkFile('app/src/a.scss', css)).toHaveLength(3)
  })

  it('accepte les tokens eux-mêmes et les fichiers hors app/src', () => {
    expect(checkFile('app/src/styles/tokens/colors.scss', 'a { color: #fff }')).toEqual([])
    expect(checkFile('app/vite.config.ts', "const c = '#fff'")).toEqual([])
  })

  it('ne confond pas un sélecteur ou une ancre avec une couleur', () => {
    expect(checkFile('app/src/a.vue', '<a href="#main">x</a> <style>#app{}</style>')).toEqual([])
  })
})

describe('images', () => {
  it('exige width et height', () => {
    expect(checkFile('app/src/a.vue', '<img src="a.png" alt="">')).toHaveLength(2)
    expect(checkFile('app/src/a.vue', '<img src="a.png" alt="" width="8" :height="h">')).toEqual([])
  })
})

describe('Markdown', () => {
  const long = 'mot '.repeat(30)

  it('refuse une ligne de plus de 100 caractères', () => {
    expect(checkFile('docs/a.md', long)).toHaveLength(1)
    expect(checkFile('README.md', long)).toHaveLength(1)
  })

  it('ignore tableaux, titres, blocs de code et docs/references', () => {
    expect(checkFile('docs/a.md', `| ${long} |`)).toEqual([])
    expect(checkFile('docs/a.md', `## ${long}`)).toEqual([])
    expect(checkFile('docs/a.md', '```\n' + long + '\n```')).toEqual([])
    expect(checkFile('docs/references/x/a.md', long)).toEqual([])
    expect(checkFile('specs.md', long)).toEqual([])
  })

  it('tolère un seul mot ou une seule URL qui déborde', () => {
    const url = 'https://example.org/' + 'a'.repeat(60)
    expect(checkFile('docs/a.md', `Voir ${url}`)).toEqual([])
    expect(checkFile('docs/a.md', `${'mot '.repeat(24)}${url}`)).toEqual([])
    expect(checkFile('docs/a.md', `${'mot '.repeat(30)}${url}`)).toHaveLength(1)
  })

  it('refuse un lien relatif cassé, accepte les existants, URL et ancres', () => {
    const doc = 'Voir [a](autre.md), [b](https://x.org), [c](#ancre), [d](autre.md#titre).'
    expect(checkFile('docs/a.md', doc, no)).toHaveLength(2)
    expect(checkFile('docs/a.md', doc, yes)).toEqual([])
  })

  it('résout les liens depuis le dossier du fichier', () => {
    const seen = []
    checkFile('docs/dev/a.md', '[x](../b.md)', (path) => (seen.push(path), true), '/repo')
    expect(seen[0].replaceAll('\\', '/')).toMatch(/\/repo\/docs\/b\.md$/)
  })

  it('ne vérifie pas les liens dans un bloc de code', () => {
    expect(checkFile('docs/a.md', '```\n[x](nope.md)\n```', no)).toEqual([])
  })
})
