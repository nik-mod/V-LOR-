import { defineConfig } from '@playwright/test'

const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4176'

export default defineConfig({
  testDir: 'tests/browser',
  use: { baseURL, reducedMotion: 'reduce' },
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --port 4176 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
