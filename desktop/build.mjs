// Bundles main and preload with esbuild and copies the built app next to them.
import { build } from 'esbuild'
import { cp, mkdir, rm, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const out = here('dist-electron')
const appDist = here('../app/dist')

try {
  await stat(`${appDist}/index.html`)
} catch {
  console.error("app/dist est absent : lancez d'abord `npm run build -w app`.")
  process.exit(1)
}

await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'cjs',
  external: ['electron'],
  sourcemap: false,
  logLevel: 'warning',
}
await build({ ...shared, entryPoints: [here('src/main.ts')], outfile: `${out}/main.cjs` })
await build({ ...shared, entryPoints: [here('src/preload.ts')], outfile: `${out}/preload.cjs` })
await cp(appDist, `${out}/renderer`, { recursive: true })
await cp(here('build/icon.ico'), `${out}/icon.ico`)
console.log('desktop : dist-electron prêt')
