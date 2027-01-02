import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

function softwareSha(): string {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA
  try {
    const sha = execSync('git rev-parse HEAD').toString().trim()
    const dirty = execSync('git status --porcelain').toString().trim() !== ''
    return dirty ? `${sha}-dirty` : sha
  } catch {
    return 'unknown'
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [{ find: /^@lumina\/(.*)$/, replacement: fileURLToPath(new URL('./packages/$1/src', import.meta.url)) }],
  },
  define: {
    'import.meta.env.VITE_BUILD_TIME': JSON.stringify(new Date().toISOString()),
    'import.meta.env.VITE_SOFTWARE_SHA': JSON.stringify(softwareSha()),
  },
})
