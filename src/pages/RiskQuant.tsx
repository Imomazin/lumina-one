import { useState } from 'react'
import { useDraft } from './useDraft'
import { emptyRegister, type Register } from '../core/calc/risk'
import { quantSchema, scenarioSchema, emptyQuant, analyse, severityMean, type QuantModel, type LossScenario, type QuantResult } from '../core/calc/quantRisk'

const field = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const num = (v: string) => (v.trim() === '' ? NaN : Number(v))

function Curve({ r }: { r: QuantResult }) {
  const W = 640, H = 260, L = 56, B = 34, pts = r.curve
  if (!pts.length) return <p className="text-slate-400">No losses occurred in any simulated year.</p>
  const maxX = pts[pts.length - 1].loss
  const x = (v: number) => L + (W - L - 12) * v / maxX, y = (p: number) => 12 + (H - B - 12) * (1 - p)
  const path = pts.map((p, i) => (i ? 'L' : 'M') + x(p.loss).toFixed(1) + ' ' + y(p.probability).toFixed(1)).join(' ')
  const fmt = (v: number) => Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'm' : Math.abs(v) >= 1e3 ? (v / 1e3).toFixed(0) + 'k' : v.toFixed(0)
  const mark = (v: number, label: string, colour: string, row: number) => v <= maxX && <g><line x1={x(v)} x2={x(v)} y1={12} y2={H - B} stroke={colour} strokeDasharray="4 3" /><text x={x(v) + 4} y={24 + row * 14} fill={colour} fontSize={11}>{label}</text></g>
  return <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-3xl" role="img" aria-label={`Loss exceedance curve. Value at risk ${fmt(r.base.valueAtRisk)}, expected shortfall ${fmt(r.base.expectedShortfall)} ${r.currency}.`}>
    {[0, 0.25, 0.5, 0.75, 1].map(p => <g key={p}><line x1={L} x2={W - 12} y1={y(p)} y2={y(p)} stroke="#24343a" /><text x={L - 6} y={y(p) + 4} fill="#94a3b8" fontSize={10} textAnchor="end">{p * 100}%</text></g>)}
    {[0, 0.25, 0.5, 0.75, 1].map(f => <text key={f} x={x(maxX * f)} y={H - B + 16} fill="#94a3b8" fontSize={10} textAnchor="middle">{fmt(maxX * f)}</text>)}
    <text x={(W + L) / 2} y={H - 4} fill="#cbd5e1" fontSize={11} textAnchor="middle">Annual loss ({r.currency})</text>
    <path d={path} fill="none" stroke="#7dd3fc" strokeWidth={2} />
    {mark(r.base.mean, 'Mean', '#a7f3d0', 0)}{mark(r.base.valueAtRisk, 'Value at risk', '#fbbf24', 1)}{mark(r.base.expectedShortfall, 'Expected shortfall', '#fb7185', 2)}
  </svg>
}

const blank = (): LossScenario => ({ id: crypto.randomUUID(), name: '', riskId: null, basis: '', frequency: 0.5, severity: { kind: 'Lognormal', p10: 10000, p90: 250000 }, treatment: null })

export default function RiskQuant() {
  const [model, setModel] = useDraft<QuantModel>('risk.quant', emptyQuant())
  const [register] = useDraft<Register>('risk.register', emptyRegister())
  const [editing, setEditing] = useState<LossScenario | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [result, setResult] = useState<{ r: QuantResult; ms: number; key: string } | null>(null)
  const key = JSON.stringify(model)
  const cur = (v: number) => model.currency + ' ' + Math.round(v).toLocaleString('en-GB')

  function setting<K extends keyof QuantModel>(k: K, v: QuantModel[K]) {
    const next = { ...model, [k]: v }
    if (quantSchema.safeParse(next).success) setModel(next)
  }
  function save() {
    if (!editing) return
    const parsed = scenarioSchema.safeParse(editing)
    if (!parsed.success) { setErrors(parsed.error.issues.map(i => (i.path.join('.') || 'value') + ': ' + i.message)); return }
    setModel(m => ({ ...m, scenarios: m.scenarios.some(s => s.id === editing.id) ? m.scenarios.map(s => s.id === editing.id ? parsed.data : s) : [...m.scenarios, parsed.data] }))
    setEditing(null); setErrors([])
  }
  function run() { const t = performance.now(); const r = analyse(model); if (r) setResult({ r, ms: Math.round(performance.now() - t), key }) }
  const stale = result && result.key !== key
  const r = result?.r

  return <section className="px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <p className="text-slate-300 max-w-3xl">Estimate annual loss in money from how often each loss scenario occurs and how severe each event is. Every scenario needs a stated basis for its estimates. These results are separate from the ordinal register scores.</p>
    <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-4">
      <label>Currency<input className={field} value={model.currency} maxLength={12} onChange={e => setting('currency', e.target.value)} /></label>
      <label>Simulated years<input type="number" min={1000} max={100000} step={1000} className={field} value={model.runs} onChange={e => setting('runs', Math.round(num(e.target.value)))} /></label>
      <label>Seed<input type="number" min={0} className={field} value={model.seed} onChange={e => setting('seed', Math.round(num(e.target.value)))} /></label>
      <label>Confidence (%)<input type="number" min={80} max={99.9} step={0.5} className={field} value={Math.round(model.confidence * 1000) / 10} onChange={e => setting('confidence', num(e.target.value) / 100)} /></label>
      <label>Event correlation<input type="number" min={0} max={0.95} step={0.05} className={field} value={model.correlation} onChange={e => setting('correlation', num(e.target.value))} /></label>
      <div className="flex items-end"><button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 w-full disabled:opacity-40" disabled={!model.scenarios.length} onClick={run}>Run simulation</button></div>
    </div>
    <fieldset className="mt-3 flex flex-wrap gap-3 items-end"><legend className="text-slate-300">Stress case applied to every scenario</legend>
      <label>Frequency × <input type="number" min={0} max={10} step={0.1} className={field + ' w-24'} value={model.stress.frequencyFactor} onChange={e => setting('stress', { ...model.stress, frequencyFactor: num(e.target.value) })} /></label>
      <label>Severity × <input type="number" min={0} max={10} step={0.1} className={field + ' w-24'} value={model.stress.severityFactor} onChange={e => setting('stress', { ...model.stress, severityFactor: num(e.target.value) })} /></label>
    </fieldset>

    <h2 className="text-lg mt-6">Loss scenarios</h2>
    <div className="overflow-x-auto"><table className="w-full mt-2 tabular-nums">
      <thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-2">Scenario</th><th>Events a year</th><th>Severity</th><th className="text-right">Expected annual loss</th><th>Treatment</th><th></th></tr></thead>
      <tbody>{model.scenarios.map(s => <tr key={s.id} className="border-b border-[#24343a]">
        <td className="p-2">{s.name}{s.riskId && <span className="text-xs text-slate-400"> · {register.risks.find(x => x.id === s.riskId)?.ref ?? 'linked risk removed'}</span>}</td><td>{s.frequency}</td>
        <td>{s.severity.kind === 'Lognormal' ? `Lognormal, P10 ${cur(s.severity.p10)}, P90 ${cur(s.severity.p90)}` : `Triangular ${cur(s.severity.min)} to ${cur(s.severity.max)}, most likely ${cur(s.severity.mode)}`}</td>
        <td className="text-right">{cur(s.frequency * severityMean(s.severity))}</td><td>{s.treatment ? `${cur(s.treatment.cost)} a year` : '—'}</td>
        <td className="text-right whitespace-nowrap"><button className="underline mr-2" onClick={() => { setEditing(s); setErrors([]) }}>Edit</button><button className="underline" onClick={() => setModel(m => ({ ...m, scenarios: m.scenarios.filter(x => x.id !== s.id) }))}>Remove</button></td></tr>)}</tbody></table></div>
    {!model.scenarios.length && <p className="text-slate-400 mt-2">No scenarios yet.</p>}
    <button className="border rounded px-4 py-2 mt-3" disabled={model.scenarios.length >= 20} onClick={() => { setEditing(blank()); setErrors([]) }}>Add scenario</button>

    {editing && <div className="mt-4 border border-[#c9ded7] rounded-xl p-5" role="dialog" aria-label="Loss scenario">
      <div className="grid md:grid-cols-3 gap-3">
        <label className="md:col-span-2">Scenario<input className={field} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></label>
        <label>Register risk<select className={field} value={editing.riskId ?? ''} onChange={e => setEditing({ ...editing, riskId: e.target.value || null })}><option value="">None</option>{register.risks.map(x => <option key={x.id} value={x.id}>{x.ref} · {x.title}</option>)}</select></label>
        <label className="md:col-span-3">Basis for the estimates<input className={field} placeholder="Loss history, industry data, expert elicitation, with dates" value={editing.basis} onChange={e => setEditing({ ...editing, basis: e.target.value })} /></label>
        <label>Events a year (mean)<input type="number" min={0} step={0.05} className={field} value={editing.frequency} onChange={e => setEditing({ ...editing, frequency: num(e.target.value) })} /></label>
        <label>Severity distribution<select className={field} value={editing.severity.kind} onChange={e => setEditing({ ...editing, severity: e.target.value === 'Lognormal' ? { kind: 'Lognormal', p10: 10000, p90: 250000 } : { kind: 'Triangular', min: 10000, mode: 50000, max: 250000 } })}><option>Lognormal</option><option>Triangular</option></select></label>
        <div />
        {editing.severity.kind === 'Lognormal'
          ? (['p10', 'p90'] as const).map(k => <label key={k}>{k === 'p10' ? 'Loss per event, 10th percentile' : 'Loss per event, 90th percentile'}<input type="number" min={0} className={field} value={(editing.severity as { p10: number; p90: number })[k]} onChange={e => setEditing({ ...editing, severity: { ...(editing.severity as { kind: 'Lognormal'; p10: number; p90: number }), [k]: num(e.target.value) } })} /></label>)
          : (['min', 'mode', 'max'] as const).map(k => <label key={k}>{{ min: 'Minimum loss per event', mode: 'Most likely loss per event', max: 'Maximum loss per event' }[k]}<input type="number" min={0} className={field} value={(editing.severity as { min: number; mode: number; max: number })[k]} onChange={e => setEditing({ ...editing, severity: { ...(editing.severity as { kind: 'Triangular'; min: number; mode: number; max: number }), [k]: num(e.target.value) } })} /></label>)}
      </div>
      <fieldset className="mt-4"><legend><label className="flex items-center gap-2"><input type="checkbox" checked={!!editing.treatment} onChange={e => setEditing({ ...editing, treatment: e.target.checked ? { cost: 0, frequencyFactor: 0.5, severityFactor: 1 } : null })} /> Proposed treatment</label></legend>
        {editing.treatment && <div className="grid md:grid-cols-3 gap-3 mt-2">
          <label>Annual cost<input type="number" min={0} className={field} value={editing.treatment.cost} onChange={e => setEditing({ ...editing, treatment: { ...editing.treatment!, cost: num(e.target.value) } })} /></label>
          <label>Frequency multiplier (0 to 1)<input type="number" min={0} max={1} step={0.05} className={field} value={editing.treatment.frequencyFactor} onChange={e => setEditing({ ...editing, treatment: { ...editing.treatment!, frequencyFactor: num(e.target.value) } })} /></label>
          <label>Severity multiplier (0 to 1)<input type="number" min={0} max={1} step={0.05} className={field} value={editing.treatment.severityFactor} onChange={e => setEditing({ ...editing, treatment: { ...editing.treatment!, severityFactor: num(e.target.value) } })} /></label>
        </div>}
      </fieldset>
      {errors.length > 0 && <ul role="alert" className="text-rose-300 mt-2 list-disc pl-5">{errors.map(e => <li key={e}>{e}</li>)}</ul>}
      <div className="flex gap-2 mt-4"><button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={save}>Save scenario</button><button className="border rounded px-4 py-2" onClick={() => setEditing(null)}>Cancel</button></div>
    </div>}

    {r && <div className="mt-8">
      <h2 className="text-lg">Results</h2>
      {stale && <p role="status" className="text-amber-300 mt-1">Settings or scenarios have changed since this run. Run the simulation again.</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
        {[['Expected annual loss', cur(r.base.mean), `± ${cur(1.96 * r.base.standardError)} sampling error (95%); exact ${cur(r.analyticMean)}`],
          [`Value at risk (${Math.round(r.confidence * 1000) / 10}%)`, cur(r.base.valueAtRisk), `${cur(r.valueAtRiskReseeded)} with seed ${r.seed + 1}`],
          ['Expected shortfall', cur(r.base.expectedShortfall), 'Average loss at or beyond value at risk'],
          ['Years with no loss', Math.round(r.base.zeroShare * 100) + '%', `Median ${cur(r.base.median)}; worst ${cur(r.base.max)}`]].map(([n, v, d]) =>
          <div key={n} className="border border-[#3b4c52] rounded-xl p-3"><p className="text-xs uppercase tracking-widest text-slate-400">{n}</p><p className="text-xl tabular-nums mt-1">{v}</p><p className="text-xs text-slate-400 mt-1">{d}</p></div>)}
      </div>
      <h3 className="mt-5">Loss exceedance curve</h3><p className="text-xs text-slate-400">Share of simulated years in which annual loss exceeds each amount.{r.curveCap < r.base.max && ` The axis stops at ${cur(r.curveCap)}; the worst simulated year lost ${cur(r.base.max)}.`}</p>
      <Curve r={r} />
      <h3 className="mt-5">Base, stress and treated</h3>
      <table className="w-full max-w-3xl tabular-nums mt-2"><thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-2">Case</th><th className="text-right">Expected annual loss</th><th className="text-right">Value at risk</th><th className="text-right">Expected shortfall</th></tr></thead>
        <tbody>{([['Base', r.base], [`Stress (frequency × ${model.stress.frequencyFactor}, severity × ${model.stress.severityFactor})`, r.stressed], ...(r.treated ? [['All proposed treatments', r.treated]] : [])] as [string, QuantResult['base']][]).map(([n, x]) =>
          <tr key={n} className="border-b border-[#24343a]"><td className="p-2">{n}</td><td className="text-right">{cur(x.mean)}</td><td className="text-right">{cur(x.valueAtRisk)}</td><td className="text-right">{cur(x.expectedShortfall)}</td></tr>)}</tbody></table>
      <h3 className="mt-5">Contribution and sensitivity</h3>
      <table className="w-full max-w-3xl tabular-nums mt-2"><thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-2">Scenario</th><th className="text-right">Expected loss</th><th className="text-right">Share</th><th className="text-right">Value at risk without it</th></tr></thead>
        <tbody>{[...r.scenarios].sort((a, b) => b.analyticMean - a.analyticMean).map(s => <tr key={s.id} className="border-b border-[#24343a]"><td className="p-2">{s.name}</td><td className="text-right">{cur(s.analyticMean)}</td><td className="text-right">{r.analyticMean > 0 ? Math.round(s.analyticMean / r.analyticMean * 100) + '%' : '—'}</td><td className="text-right">{cur(s.valueAtRiskWithout)}</td></tr>)}</tbody></table>
      {r.treatments.length > 0 && <><h3 className="mt-5">Risk-adjusted treatment evaluation</h3>
        <table className="w-full max-w-3xl tabular-nums mt-2"><thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-2">Scenario</th><th className="text-right">Annual cost</th><th className="text-right">Expected loss avoided</th><th className="text-right">Net benefit</th><th className="text-right">Value at risk reduction</th></tr></thead>
          <tbody>{r.treatments.map(t => <tr key={t.id} className="border-b border-[#24343a]"><td className="p-2">{t.name}</td><td className="text-right">{cur(t.cost)}</td><td className="text-right">{cur(t.meanReduction)}</td><td className={'text-right ' + (t.netBenefit < 0 ? 'text-rose-300' : '')}>{cur(t.netBenefit)}</td><td className="text-right">{cur(t.valueAtRiskReduction)}</td></tr>)}</tbody></table></>}
      <h3 className="mt-5">Assumptions and limitations</h3>
      <ul className="list-disc pl-5 mt-1 text-slate-300">{r.disclosures.map(d => <li key={d}>{d}</li>)}<li>Run time {result.ms} ms.</li></ul>
    </div>}
  </section>
}
