// Live check of the hosted assistant against the real model through AI Gateway, synthetic data only.
// Asks one question per engine and one cross-engine question on a demonstration workspace, then the
// same finance question on the second workspace, and checks that answers are grounded and differ.
// Auth: the Vercel OIDC token (on Vercel or after `vercel env pull`) or AI_GATEWAY_API_KEY.
// Usage: node scripts/assistant-live-check.mjs [outfile.json]
import { writeFileSync } from 'node:fs'
import { createHandler } from '../api/_lib/assistant.mjs'

const handler = createHandler({ env: { ...process.env, LUMINA_AI_DAILY_BUDGET_USD: process.env.LUMINA_AI_DAILY_BUDGET_USD ?? '0.25' } })
const checks = [
  { pillar: 'Lumina S', demoId: 'calder', question: 'How stable is the ranking of our strategic options, and which option leads?', expectTools: ['get_strategy_analysis'] },
  { pillar: 'Lumina R', demoId: 'fenmoor', question: 'Which risks exceed appetite, and what is the simulated value at risk?', expectTools: ['get_risk_analysis'] },
  { pillar: 'Lumina F', demoId: 'fenmoor', question: 'Which projects should we fund within the capital budget, and why?', expectTools: ['get_finance_analysis'] },
  { pillar: 'Lumina ONE', demoId: 'fenmoor', question: 'Give me a board summary across strategy, risk and finance for this scenario.', expectTools: ['get_strategy_analysis', 'get_risk_analysis', 'get_finance_analysis'] },
  { pillar: 'Lumina F (second dataset)', demoId: 'calder', question: 'Which projects should we fund within the capital budget, and why?', expectTools: ['get_finance_analysis'] },
]

function ask(body, ip) {
  const chunks = []
  const res = { statusCode: 0, writableEnded: false, setHeader() {}, flushHeaders() {}, write(c) { chunks.push(c); return true }, end(c) { if (c) chunks.push(c); this.writableEnded = true } }
  return handler({ method: 'POST', headers: { 'x-forwarded-for': ip }, body, on() {} }, res).then(() => {
    if (res.statusCode !== 200) return { status: res.statusCode, error: JSON.parse(chunks.join('')) }
    return { status: 200, events: chunks.join('').trim().split('\n\n').map(f => JSON.parse(f.slice(6))) }
  })
}

const results = []
for (const [i, c] of checks.entries()) {
  const started = Date.now()
  const r = await ask({ dataset: 'demo', demoId: c.demoId, question: c.question }, '192.0.2.' + (i + 1))
  if (r.status !== 200) { results.push({ ...c, pass: false, status: r.status, error: r.error }); console.log('FAIL', c.pillar, r.status, r.error?.message); continue }
  const done = r.events.find(e => e.type === 'done')
  const error = r.events.find(e => e.type === 'error')
  const tools = r.events.filter(e => e.type === 'tool').map(e => e.name)
  const missingTools = c.expectTools.filter(t => !tools.includes(t))
  const row = { ...c, seconds: (Date.now() - started) / 1000, model: done?.model, tools, missingTools, untraced: done?.untraced ?? [], usage: done?.usage, error: error?.message ?? null, answer: done?.answer ?? '' }
  row.pass = !error && !!done?.answer && missingTools.length === 0 && row.untraced.length === 0
  results.push(row)
  console.log(row.pass ? 'PASS' : 'CHECK', c.pillar, '| model', row.model, '| tools', tools.join(','), '| untraced', row.untraced.join(',') || 'none', '| tokens', row.usage ? row.usage.inputTokens + row.usage.cacheReadTokens + '/' + row.usage.outputTokens : '-', '|', row.seconds + 's')
}
const f = results.filter(r => r.pillar.startsWith('Lumina F'))
const differ = f.length === 2 && f[0].answer && f[1].answer && f[0].answer !== f[1].answer
console.log('Same question, two datasets, different answers:', differ)
const out = process.argv[2]
if (out) writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), results, differ }, null, 2))
process.exit(results.every(r => r.pass) && differ ? 0 : 1)
