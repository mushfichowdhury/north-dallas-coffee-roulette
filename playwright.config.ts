import { defineConfig } from '@playwright/test'

const preview = (port: number, env: Record<string, string>) => ({
  command: `npx vite preview --port ${port} --strictPort --bypass-lock`,
  url: `http://localhost:${port}`,
  env: { GOOGLE_PLACES_KEY: '', APP_PASSCODE: '', SESSION_SECRET: '', ...env },
})

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 }, hasTouch: true },
  webServer: [
    preview(4173, {}),
    // Locked, with a key that isn't real, so nothing here can reach Google's results.
    preview(4174, { GOOGLE_PLACES_KEY: 'not-a-real-key', APP_PASSCODE: 'beans', SESSION_SECRET: 'only-for-browser-tests-0123456789' }),
  ],
})
