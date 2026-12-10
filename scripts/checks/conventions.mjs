// Repository conventions: node scripts/checks/conventions.mjs [files…] (no argument = whole repo)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const MAX_LINE = 100
const SKIPPED_DIRS = new Set([
  'node_modules',
  '.git',
  '.claude',
  '.local',
  'dist',
  'vendor',
  'coverage',
  'target',
])

// Docs announced by existing links and not written yet: delete each entry once its file exists.
const PENDING_TARGETS = []

const posix = (path) => path.split(sep).join('/')

const isTokenFile = (file) => file.startsWith('app/src/styles/tokens/')
const isAppSource = (file) => /^app\/src\/.+\.(vue|scss|css|ts)$/.test(file) && !isTokenFile(file)
const isVue = (file) => file.endsWith('.vue')
const isCheckedDoc = (file) =>
  file.endsWith('.md') &&
  ((file.startsWith('docs/') && !file.startsWith('docs/references/')) ||
    file === 'AGENTS.md' ||
    file === 'README.md')

const RAW_COLOUR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(/g

/** Lines of a Markdown file with their code-block status. */
function markdownLines(content) {
  let inCode = false
  return content.split(/\r?\n/).map((text, index) => {
    const fence = /^\s*(```|~~~)/.test(text)
    if (fence) inCode = !inCode
    return { text, number: index + 1, code: inCode || fence }
  })
}

/** True when the only overflow of a long line is one unbreakable word or URL. */
export function overflowsOnlyByOneWord(line) {
  const tokens = line.trim().split(/\s+/)
  const longest = tokens.reduce((a, b) => (b.length > a.length ? b : a), '')
  return longest.length >= 30 && line.length - longest.length - 1 <= MAX_LINE
}

/** Returns the problems of one file as `file:line message` strings. `exists` is injectable. */
export function checkFile(file, content, exists = existsSync, root = '.') {
  const problems = []
  const add = (line, message) => problems.push(`${file}:${line} ${message}`)

  if (isAppSource(file)) {
    content.split(/\r?\n/).forEach((text, i) => {
      for (const match of text.matchAll(RAW_COLOUR)) {
        add(i + 1, `couleur brute « ${match[0]} » : utiliser un token (app/src/styles/tokens)`)
      }
    })
  }

  if (isVue(file)) {
    for (const match of content.matchAll(/<img\b[^>]*>/gs)) {
      const tag = match[0]
      const line = content.slice(0, match.index).split('\n').length
      for (const attr of ['width', 'height']) {
        if (!new RegExp(`[\\s:]${attr}\\s*=`).test(tag)) add(line, `<img> sans ${attr}`)
      }
    }
  }

  if (isCheckedDoc(file)) {
    for (const { text, number, code } of markdownLines(content)) {
      if (code) continue
      const trimmed = text.trimStart()
      const exempt = trimmed.startsWith('|') || trimmed.startsWith('#')
      if (!exempt && [...text].length > MAX_LINE && !overflowsOnlyByOneWord(text)) {
        add(number, `ligne de ${[...text].length} caractères (${MAX_LINE} au plus)`)
      }
      for (const link of text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const target = link[1].split('#')[0]
        if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue
        const path = resolve(root, dirname(file), decodeURIComponent(target))
        if (!exists(path) && !PENDING_TARGETS.some((p) => posix(path).endsWith(p)))
          add(number, `lien relatif cassé : ${link[1]}`)
      }
    }
  }
  return problems
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIPPED_DIRS.has(name)) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

export function run(root, args) {
  const files = (args.length ? args.map((file) => resolve(root, file)) : walk(root))
    .map((file) => posix(relative(root, file)))
    .filter((file) => existsSync(join(root, file)) && !file.startsWith('..'))
  return files.flatMap((file) =>
    checkFile(file, readFileSync(join(root, file), 'utf8'), existsSync, root),
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
  const problems = run(root, process.argv.slice(2))
  if (problems.length) {
    console.error(problems.join('\n'))
    console.error(`\n${problems.length} problème(s) de conventions`)
    process.exit(1)
  }
  console.log('Conventions : ok')
}
