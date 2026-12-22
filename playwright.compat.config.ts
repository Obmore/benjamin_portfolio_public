import { defineConfig, devices } from '@playwright/test'
import config from './playwright.config'

// Functional checks across engines; the site has no pixel baselines.
// The list is manual: a new cross-engine spec must be added to `testMatch` by hand.
export default defineConfig({
  ...config,
  testMatch: ['privacy.spec.ts', 'muhely.spec.ts', 'jogi-linkek.spec.ts', 'mozgas.spec.ts', 'horgony.spec.ts', 'epul.spec.ts'],
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
})
