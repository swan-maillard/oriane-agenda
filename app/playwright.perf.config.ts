import { defineConfig, devices } from '@playwright/test'

// Timings on heavy data, never part of `npm run ci`: `npm run perf -w app`.
const port = Number(process.env.E2E_PORT ?? 4209)
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './perf',
  workers: 1,
  reporter: 'list',
  use: { baseURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Readable function names in CPU profiles (PERF_PROFILE).
      command: `${process.env.PERF_PROFILE ? 'npx vite build --minify false' : 'npm run build'} && npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
