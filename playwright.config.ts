import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 }, hasTouch: true },
  webServer: { command: 'npx vite preview --port 4173 --strictPort --bypass-lock', url: 'http://localhost:4173' },
})
