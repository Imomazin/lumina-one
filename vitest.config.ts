import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [{ find: /^@lumina\/(.*)$/, replacement: fileURLToPath(new URL('./packages/$1/src', import.meta.url)) }],
  },
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
    include: ['tests/intelligence.test.js', 'packages/**/*.test.ts', 'src/**/*.test.{ts,tsx}'],
  },
})
