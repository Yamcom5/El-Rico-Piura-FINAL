import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: 'audit.spec.ts',
  globalTimeout: 90_000,
  outputDir: '../../test-results/audit',
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:15431',
    screenshot: 'only-on-failure',
  },
})
