import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4173/bible-study/',
    serviceWorkers: 'allow',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'android', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npx tsx e2e/prepare.ts && npx vite preview --outDir e2e/.dist --port 4173 --strictPort',
    url: 'http://localhost:4173/bible-study/',
    reuseExistingServer: false,
    timeout: 180_000,
    env: { VITE_BASE: '/bible-study/' },
  },
});
