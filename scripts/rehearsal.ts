/**
 * Generates a synthetic rehearsal export: npm run rehearsal -- <output-dir> [participants] [seed]
 * Responses are machine-generated and labelled; they are not participant data.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import path from 'node:path'
import { buildExport, syntheticRehearsal } from '@lumina/research'

const [out = 'rehearsal-export', n = '12', seed = '20270122'] = process.argv.slice(2)
let sha = 'unknown'
try {
  sha = execSync('git rev-parse HEAD').toString().trim()
} catch {
  /* not a git checkout */
}
const bundle = syntheticRehearsal(
  {
    experimentId: 'REHEARSAL-AD', protocolVersion: '0.1.0-draft', design: 'between_subjects', conditions: ['A', 'D'],
    caseIds: ['CASE-EXP', 'CASE-TURN'], participantCount: Number(n), randomSeed: Number(seed), aiConfiguration: 'disabled', mode: 'rehearsal_synthetic',
  },
  sha,
)
const { files } = buildExport(bundle)
mkdirSync(out, { recursive: true })
for (const [name, body] of Object.entries(files)) writeFileSync(path.join(out, name), body)
console.log(`Wrote ${Object.keys(files).length} files for ${bundle.records.length} synthetic task records to ${out}`)
