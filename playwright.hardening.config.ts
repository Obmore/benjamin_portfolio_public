import { defineConfig, devices } from '@playwright/test'
import config from './playwright.config'

// Cross-engine and phone run of the hardening specs. It is NOT in CI (the main config's chromium project already runs these specs on every PR; Firefox and WebKit are slow and the
// Actions budget is tight, see playwright.compat.config.ts): run it by hand before a merge that touches the world or the plain-page fallback:
//   npx playwright test -c playwright.hardening.config.ts
export default defineConfig({
  ...config,
  testMatch: ['hardening-*.spec.ts'],
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'phone-chromium', use: { ...devices['Pixel 7'] } },
    { name: 'phone-webkit', use: { ...devices['iPhone 14'] } },
  ],
})
