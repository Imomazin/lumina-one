// Bundles a TypeScript entry point with the @lumina/* aliases and runs it in Node.
// Usage: node scripts/run-ts.mjs <entry.ts> [args...]
import { build } from 'esbuild'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const [entry, ...rest] = process.argv.slice(2)
if (!entry) {
  console.error('usage: node scripts/run-ts.mjs <entry.ts> [args...]')
  process.exit(2)
}
const outfile = path.join(mkdtempSync(path.join(tmpdir(), 'lumina-')), 'entry.mjs')
await build({
  entryPoints: [path.resolve(entry)],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile,
  logLevel: 'warning',
  plugins: [{
    name: 'lumina-alias',
    setup(b) {
      b.onResolve({ filter: /^@lumina\// }, (a) => ({ path: path.join(root, 'packages', a.path.slice('@lumina/'.length), 'src', 'index.ts') }))
    },
  }],
})
process.argv = [process.argv[0], entry, ...rest]
await import(pathToFileURL(outfile).href)
