// npm run ci: every check in order, stops at the first failure and prints a summary.
import { spawnSync } from 'node:child_process'
import { root } from './lib/env.mjs'

export const steps = [
  { name: 'format:check', cmd: 'npm run format:check' },
  { name: 'lint', cmd: 'npm run lint' },
  { name: 'typecheck', cmd: 'npm run typecheck' },
  { name: 'test', cmd: 'npm test' },
  { name: 'build', cmd: 'npm run build' },
  { name: 'e2e', cmd: 'npm run e2e' },
]

const results = []
let failed = false
for (const step of steps) {
  if (step.skip) {
    results.push({ name: step.name, status: 'ignoré', seconds: 0 })
    continue
  }
  console.log(`\n=== ${step.name} : ${step.cmd}`)
  const start = Date.now()
  const { status } = spawnSync(step.cmd, { cwd: root, stdio: 'inherit', shell: true })
  const seconds = (Date.now() - start) / 1000
  results.push({ name: step.name, status: status === 0 ? 'ok' : 'ÉCHEC', seconds })
  if (status !== 0) {
    failed = true
    break
  }
}

console.log('\n=== Résumé')
for (const { name, status, seconds } of results) {
  console.log(`${status.padEnd(7)} ${name.padEnd(14)} ${seconds ? seconds.toFixed(1) + ' s' : ''}`)
}
if (failed) {
  console.log('\nnpm run ci : ÉCHEC')
  process.exit(1)
}
console.log('\nnpm run ci : tout est vert')
