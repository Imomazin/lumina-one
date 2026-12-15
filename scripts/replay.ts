/**
 * Replay a research bundle: npm run replay -- <bundle.json>
 * Exits 0 only if every deterministic value in the bundle is reproduced.
 */
import { readFileSync } from 'node:fs'
import { replayBundle, type ResearchBundle } from '@lumina/research'

const file = process.argv[2]
if (!file) {
  console.error('usage: npm run replay -- <bundle.json>')
  process.exit(2)
}
const bundle = JSON.parse(readFileSync(file, 'utf8')) as ResearchBundle
const { ok, checks } = replayBundle(bundle)
const failed = checks.filter((c) => !c.ok)
const byCheck = new Map<string, { pass: number; fail: number }>()
for (const c of checks) {
  const t = byCheck.get(c.check) ?? { pass: 0, fail: 0 }
  if (c.ok) t.pass++
  else t.fail++
  byCheck.set(c.check, t)
}
console.log(`Replay of ${bundle.config.experimentId} (software ${bundle.softwareSha})`)
for (const [k, v] of byCheck) console.log(`  ${k}: ${v.pass} reproduced, ${v.fail} differ`)
for (const f of failed) console.log(`  DIFFERS  ${f.check}  ${f.subject}  ${f.detail}`)
console.log(ok ? 'RESULT: all deterministic values reproduced' : 'RESULT: replay found differences')
process.exit(ok ? 0 : 1)
