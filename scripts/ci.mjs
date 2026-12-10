// npm run ci: every check, in four independent groups run side by side (the CI workflow runs the
// same groups as parallel jobs: `node scripts/ci.mjs <group>`). A group stops at its first failure.
import { spawn } from 'node:child_process'
import { root } from './lib/env.mjs'

export const groups = {
  static: [
    { name: 'format:check', cmd: 'npm run format:check' },
    { name: 'lint', cmd: 'npm run lint' },
    { name: 'typecheck', cmd: 'npm run typecheck' },
  ],
  unit: [{ name: 'test', cmd: 'npm test' }],
  e2e: [
    // The type check runs in `static`: this build only produces the bundles the tests serve.
    { name: 'build', cmd: 'npm run build:bundles' },
    { name: 'e2e', cmd: 'npm run e2e', env: { E2E_PREBUILT: '1' } },
  ],
  // The storage crate has no Tauri dependency: no WebView needed to check it.
  rust: [
    { name: 'cargo fmt', cmd: 'cargo fmt --all --check --manifest-path desktop/Cargo.toml' },
    {
      name: 'clippy',
      cmd: 'cargo clippy -p agenda-storage --all-targets --locked --manifest-path desktop/Cargo.toml -- -D warnings',
    },
    {
      name: 'cargo test',
      cmd: 'cargo test -p agenda-storage --locked --manifest-path desktop/Cargo.toml',
    },
  ],
}

function run(step) {
  return new Promise((resolve) => {
    const start = Date.now()
    let output = ''
    const child = spawn(step.cmd, {
      cwd: root,
      shell: true,
      env: { ...process.env, FORCE_COLOR: '0', ...step.env },
    })
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('close', (status) => resolve({ status, output, seconds: (Date.now() - start) / 1000 }))
  })
}

async function runGroup(name) {
  const results = []
  for (const step of groups[name]) {
    const { status, output, seconds } = await run(step)
    results.push({ group: name, name: step.name, ok: status === 0, seconds })
    if (status !== 0 || process.argv[2]) {
      console.log(`\n=== ${step.name} : ${step.cmd}\n${output}`)
    }
    if (status !== 0) break
  }
  return results
}

const wanted = process.argv[2] ? [process.argv[2]] : Object.keys(groups)
if (wanted.some((name) => !groups[name])) {
  console.error(`Groupes : ${Object.keys(groups).join(', ')}`)
  process.exit(2)
}
const start = Date.now()
const results = (await Promise.all(wanted.map(runGroup))).flat()

console.log('\n=== Résumé')
for (const { group, name, ok, seconds } of results) {
  console.log(
    `${ok ? 'ok     ' : 'ÉCHEC  '} ${group.padEnd(7)} ${name.padEnd(14)} ${seconds.toFixed(1)} s`,
  )
}
const total = ((Date.now() - start) / 1000).toFixed(1)
const failed = results.some((r) => !r.ok)
console.log(`\nnpm run ci : ${failed ? 'ÉCHEC' : 'tout est vert'} (${total} s)`)
process.exit(failed ? 1 : 0)
