// commit-msg hook: node scripts/checks/commit-message.mjs <file>
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TYPES = 'feat|fix|perf|refactor|test|docs|style|build|ci|chore|revert'
const FIRST_LINE = new RegExp(`^(?:${TYPES})(?:\\([a-z0-9._/-]+\\))?!?: \\S.*$`)

/** Returns the problems of a commit message (empty array = valid). */
export function checkCommitMessage(message) {
  const lines = message.split(/\r?\n/).filter((line) => !line.startsWith('#'))
  const first = lines[0] ?? ''
  // git-generated messages are accepted as they are
  if (/^(Merge|Revert|fixup!|squash!) /.test(first)) return []
  const problems = []
  if (!FIRST_LINE.test(first)) {
    problems.push(
      `Première ligne attendue : type(scope)?: résumé — types : ${TYPES.replaceAll('|', ', ')}`,
    )
  }
  if ([...first].length > 72)
    problems.push(`Première ligne de ${[...first].length} caractères (72 au plus)`)
  if (lines.some((line) => /^co-authored-by:/i.test(line)))
    problems.push('Pas de ligne Co-Authored-By')
  return problems
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2]
  if (!file) {
    console.error('Usage : node scripts/checks/commit-message.mjs <fichier>')
    process.exit(2)
  }
  const problems = checkCommitMessage(readFileSync(file, 'utf8'))
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
}
