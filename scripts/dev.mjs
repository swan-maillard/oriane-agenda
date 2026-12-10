// npm run dev: the interface in the browser (data in localStorage). DEV_PORT_OFFSET=n moves the
// port (5173+n) so worktrees can run side by side.
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { root } from './lib/env.mjs'

const port = 5173 + Number(process.env.DEV_PORT_OFFSET ?? 0)
const child = spawn('npx', ['vite', '--port', String(port), '--strictPort'], {
  cwd: join(root, 'app'),
  stdio: 'inherit',
  shell: process.platform === 'win32',
})
child.on('exit', (code) => process.exit(code ?? 0))
