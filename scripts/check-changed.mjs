// npm run check:changed -- <files>: typecheck + related unit tests of each touched workspace.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { root } from './lib/env.mjs'

const files = process.argv
  .slice(2)
  .map((file) => relative(root, resolve(root, file)).split(sep).join('/'))
  .filter((file) => /\.(ts|vue)$/.test(file))

const workspaces = new Map()
for (const file of files) {
  const [first, second] = file.split('/')
  const dir = first === 'packages' ? `packages/${second}` : first
  if (!existsSync(join(root, dir, 'package.json'))) continue
  workspaces.set(dir, [...(workspaces.get(dir) ?? []), file.slice(dir.length + 1)])
}

let failed = false
for (const [dir, related] of workspaces) {
  const scripts = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8')).scripts ?? {}
  const steps = []
  if (scripts.typecheck) steps.push(['npm', ['run', 'typecheck']])
  if (scripts.test)
    steps.push(['npx', ['vitest', 'related', '--run', '--passWithNoTests', ...related]])
  for (const [cmd, args] of steps) {
    console.log(`\n[${dir}] ${cmd} ${args.join(' ')}`)
    const { status } = spawnSync(cmd, args, {
      cwd: join(root, dir),
      stdio: 'inherit',
      shell: process.platform === 'win32',
    })
    if (status !== 0) failed = true
  }
}
if (!workspaces.size) console.log('Aucun fichier .ts ou .vue à vérifier.')
process.exit(failed ? 1 : 0)
