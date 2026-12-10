// npm run package | npm run release: builds the per-user NSIS installer with Tauri.
// `release` also signs the update, writes latest.json (Tauri updater) and latest.yml (lets the
// installed Electron 1.0.0 update itself into this version), then publishes the GitHub release.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const mode = process.argv[2]
if (!['package', 'release'].includes(mode)) {
  console.error('usage : node scripts/bundle.mjs package|release')
  process.exit(1)
}
const desktop = fileURLToPath(new URL('..', import.meta.url))
const root = join(desktop, '..')
const repo = 'swan-maillard/oriane-agenda'
const { version } = JSON.parse(readFileSync(join(desktop, 'package.json'), 'utf8'))
const tag = `v${version}`

function run(cmd, args, cwd = root) {
  const { status } = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: true })
  if (status !== 0) process.exit(status ?? 1)
}

if (mode === 'release') {
  // Tauri accepts the key's path; this script never reads it.
  process.env.TAURI_SIGNING_PRIVATE_KEY ??= join(root, '.secrets', 'updater.key')
  if (!existsSync(process.env.TAURI_SIGNING_PRIVATE_KEY)) {
    console.error(`Clé de signature absente : ${process.env.TAURI_SIGNING_PRIVATE_KEY}`)
    process.exit(1)
  }
  if (process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD === undefined) {
    console.error('TAURI_SIGNING_PRIVATE_KEY_PASSWORD manque (le mot de passe de la clé).')
    process.exit(1)
  }
  const existing = spawnSync('gh', ['release', 'view', tag, '--repo', repo], { shell: true })
  if (existing.status === 0) {
    console.error(`La version ${tag} existe déjà : changez la version de desktop/package.json.`)
    process.exit(1)
  }
}

run('npm', ['run', 'build', '-w', 'app'])
const noUpdater = '"{\\"bundle\\":{\\"createUpdaterArtifacts\\":false}}"'
run('npx', ['tauri', 'build', ...(mode === 'package' ? ['--config', noUpdater] : [])], desktop)

const nsis = join(desktop, 'target', 'release', 'bundle', 'nsis')
const builtName = readdirSync(nsis).find((n) => n.endsWith(`_${version}_x64-setup.exe`))
if (!builtName) throw new Error(`Installateur ${version} introuvable dans ${nsis}`)
const built = join(nsis, builtName)
const out = join(root, 'dist-desktop')
const setupName = `Agenda-Oriane-Setup-${version}.exe`
const setup = join(out, setupName)
mkdirSync(out, { recursive: true })
copyFileSync(built, setup)
console.log(`${setup} : ${(statSync(setup).size / 1024 / 1024).toFixed(1)} Mo`)
if (mode === 'package') process.exit(0)

const bytes = readFileSync(setup)
const url = `https://github.com/${repo}/releases/download/${tag}/${setupName}`
const now = new Date().toISOString()
writeFileSync(
  join(out, 'latest.json'),
  JSON.stringify(
    {
      version,
      notes: `Version ${version}`,
      pub_date: now,
      platforms: {
        'windows-x86_64': { signature: readFileSync(`${built}.sig`, 'utf8').trim(), url },
      },
    },
    null,
    2,
  ),
)
const sha512 = createHash('sha512').update(bytes).digest('base64')
writeFileSync(
  join(out, 'latest.yml'),
  [
    `version: ${version}`,
    'files:',
    `  - url: ${setupName}`,
    `    sha512: ${sha512}`,
    `    size: ${bytes.length}`,
    `path: ${setupName}`,
    `sha512: ${sha512}`,
    `releaseDate: '${now}'`,
    '',
  ].join('\n'),
)
run('gh', [
  'release',
  'create',
  tag,
  '--repo',
  repo,
  '--title',
  `"Agenda d'Oriane ${version}"`,
  '--notes',
  `"Version ${version}"`,
  `"${setup}"`,
  `"${join(out, 'latest.json')}"`,
  `"${join(out, 'latest.yml')}"`,
])
