import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { apiPlugin } from './dev/apiPlugin.ts'

export default defineConfig(({ mode }) => {
  const { GOOGLE_PLACES_KEY, APP_PASSCODE, SESSION_SECRET } = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), apiPlugin({ GOOGLE_PLACES_KEY, APP_PASSCODE, SESSION_SECRET })],
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.ts',
      include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
    },
  }
})
