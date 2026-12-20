import { useState } from 'react'
import { z } from 'zod'
import { useDraft } from './useDraft'
import { NumberField } from './FinanceStatements'
import type { Opportunity } from '../core/calc/strategy'
import {
  emptyPortfolio, blankOption, fromOpportunities, rank, dominated, sensitivity, selectPortfolio, balance, linkWarnings, activeWeights, normalise,
  horizons, linkKinds, type Portfolio, type StrategicOption, type Criterion, type LinkKind, type Score,
} from '../core/calc/options'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const small = 'bg-[#10171b] border border-[#3b4c52] rounded p-1'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const primary = 'bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 disabled:opacity-40'
const uid = () => Math.random().toString(36).slice(2, 10)
const kindLabel: Record<LinkKind, string> = { exclusive: 'is mutually exclusive with', complementary: 'complements', requires: 'requires' }
const palette = ['#65cdbe', '#f1c57b', '#ff978c', '#a78bfa', '#7dd3fc', '#fda4af', '#bef264', '#fdba74', '#c4b5fd', '#99f6e4', '#fcd34d', '#f9a8d4', '#86efac', '#93c5fd', '#fca5a5', '#d9f99d']

type TextKey = 'rationale' | 'evidence' | 'financial' | 'timing' | 'dependencies' | 'opportunityCost' | 'competitiveResponse' | 'riskAssumptions' | 'implementation'
const textFields: [TextKey, string][] = [
  ['rationale', 'Strategic rationale'], ['evidence', 'Evidence'], ['financial', 'Financial implications'], ['timing', 'Timing'],
  ['dependencies', 'Dependencies'], ['opportunityCost', 'Opportunity cost'], ['competitiveResponse', 'Likely competitive response'],
  ['riskAssumptions', 'Risk assumptions'], ['implementation', 'Implementation requirements'],
]

function Range({ low, score, high }: { low: number; score: number; high: number }) {
  const x = (v: number) => (v - 1) / 4 * 120
  return <svg viewBox="-4 0 128 14" className="w-32 h-4" role="img" aria-label={`Score ${score.toFixed(2)}, stated range ${low.toFixed(2)} to ${high.toFixed(2)} on a 1 to 5 scale`}>
    <line x1="0" x2="120" y1="7" y2="7" stroke="#3b4c52" /><line x1={x(low)} x2={x(high)} y1="7" y2="7" stroke="#c9ded7" strokeWidth="4" strokeLinecap="round" />
    <circle cx={x(score)} cy="7" r="4" fill="#f1c57b" /></svg>
}

function ScoreEditor({ criterion, score, onChange }: { criterion: Criterion; score: Score; onChange: (s: Score) => void }) {
  const set = (k: keyof Score, v: number) => {
    const next = { ...score, [k]: v }
    if (k === 'value') { next.low = Math.min(next.low, v); next.high = Math.max(next.high, v) }
    if (k === 'low') { next.value = Math.max(next.value, v); next.high = Math.max(next.high, next.value) }
    if (k === 'high') { next.value = Math.min(next.value, v); next.low = Math.min(next.low, next.value) }
    onChange(next)
  }
  return <fieldset className="border border-[#3b4c52] rounded p-2"><legend className="px-1 text-sm">{criterion.name}{criterion.lowerIsBetter ? ' (lower is better)' : ''}</legend>
    <div className="grid grid-cols-3 gap-2">{(['low', 'value', 'high'] as const).map(k => <label key={k} className="text-xs">{k === 'value' ? 'Rating' : k === 'low' ? 'Low' : 'High'}
      <select className={input} value={score[k]} onChange={e => set(k, Number(e.target.value))}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></label>)}</div></fieldset>
}

export default function StrategyOptions() {
  const [p, setP] = useDraft<Portfolio | null>('strategy.portfolio', null)
  const [opportunities] = useDraft<Opportunity[]>('strategy.1', [])
  const [marketWeight] = useDraft('strategy.7', 40)
  const [selected, setSelected] = useState<string | null>(null)
  const [linkDraft, setLinkDraft] = useState<{ kind: LinkKind; b: string }>({ kind: 'exclusive', b: '' })

  if (!p) return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm max-w-3xl">
    <h2 className="text-2xl">Strategic options and portfolio</h2>
    <p className="mt-2 text-slate-300">Develop each option with its rationale, resources, evidence, timing and risks, rate it against criteria you define, and find the best portfolio within a resource limit while respecting options that exclude or depend on each other.</p>
    <div className="flex flex-wrap gap-3 mt-5">
      <button className={primary} onClick={() => setP(emptyPortfolio())}>Start an option portfolio</button>
      {opportunities.length > 0 && <button className="border rounded px-4 py-2" onClick={() => setP(fromOpportunities(opportunities, marketWeight))}>Start from the {opportunities.length} assessed opportunit{opportunities.length > 1 ? 'ies' : 'y'}</button>}
    </div>
  </section>

  const weights = activeWeights(p)
  const policy = p.policies.find(x => x.id === p.activePolicy) ?? p.policies[0]
  const ranked = rank(p.options, p.criteria, weights)
  const dom = dominated(p.options, p.criteria)
  const sel = selectPortfolio(p, weights)
  const bal = balance(p.options, sel.chosen)
  const sens = sensitivity(p.options, p.criteria, weights)
  const warnings = linkWarnings(p)
  const name = (i: string) => p.options.find(o => o.id === i)?.name ?? i
  const colour = (i: string) => palette[p.options.findIndex(o => o.id === i) % palette.length]
  const current = p.options.find(o => o.id === selected)
  const norm = normalise(p.criteria, weights)
  const setOption = (o: StrategicOption) => setP({ ...p, options: p.options.map(x => x.id === o.id ? o : x) })
  const overlap = ranked.length > 1 && ranked[0].low < ranked[1].high - 1e-9

  const addOption = () => { const o = blankOption(p.criteria, uid(), 'Option ' + (p.options.length + 1)); setP({ ...p, options: [...p.options, o] }); setSelected(o.id) }
  const addCriterion = () => {
    const c = { id: uid(), name: 'Criterion ' + (p.criteria.length + 1), lowerIsBetter: false, description: '' }
    setP({ ...p, criteria: [...p.criteria, c], options: p.options.map(o => ({ ...o, scores: { ...o.scores, [c.id]: { value: 3, low: 3, high: 3 } } })), policies: p.policies.map(x => ({ ...x, weights: { ...x.weights, [c.id]: 0 } })) })
  }
  const removeCriterion = (cid: string) => {
    if (!window.confirm('Remove this criterion and every rating against it?')) return
    setP({ ...p, criteria: p.criteria.filter(c => c.id !== cid), options: p.options.map(o => ({ ...o, scores: Object.fromEntries(Object.entries(o.scores).filter(([k]) => k !== cid)) })), policies: p.policies.map(x => ({ ...x, weights: Object.fromEntries(Object.entries(x.weights).filter(([k]) => k !== cid)) })) })
  }
  const exportCsv = () => {
    const cell = (v: string | number) => { const s = String(v); return typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? "'" + s : /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
    const head = ['Rank', 'Option', 'Horizon', 'Score', 'Low', 'High', 'Resources (' + p.resourceUnit + ')', 'In recommended portfolio', 'Dominated by', ...p.criteria.map(c => c.name + (c.lowerIsBetter ? ' (lower is better)' : '')), ...textFields.map(([, n]) => n)]
    const rows = ranked.map(r => { const o = p.options.find(x => x.id === r.id)!; return [r.rank, o.name, o.horizon, r.score.toFixed(3), r.low.toFixed(3), r.high.toFixed(3), o.resources, sel.chosen.includes(o.id) ? 'Yes' : 'No', (dom.find(d => d.id === o.id)?.by ?? []).map(name).join('; '), ...p.criteria.map(c => `${o.scores[c.id].value} (${o.scores[c.id].low}–${o.scores[c.id].high})`), ...textFields.map(([k]) => o[k])] })
    const url = URL.createObjectURL(new Blob(['\uFEFF' + [['Policy', policy.name], head, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
    const a = document.createElement('a'); a.href = url; a.download = 'lumina-strategic-options.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="flex flex-wrap items-end gap-3">
      <div><h2 className="text-2xl">Strategic options and portfolio</h2><p className="text-slate-400">Ordinal ratings 1 to 5 · weighting policy “{policy.name}” · not probabilities or value estimates</p></div>
      <button className={primary + ' ml-auto'} disabled={p.options.length >= 16} onClick={addOption}>New option</button>
      {p.options.length > 0 && <button className="border rounded px-3 py-2" onClick={exportCsv}>Export CSV</button>}
      <button className="border rounded px-3 py-2 text-rose-300" onClick={() => { if (window.confirm('Remove the option portfolio from this draft?')) setP(null) }}>Remove portfolio</button>
    </div>

    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <div className={card}><h3 className="text-lg">Criteria and weighting policy</h3>
        <div className="flex flex-wrap gap-2 items-end mt-2">
          <label className="text-sm">Policy<select className={input} value={p.activePolicy} onChange={e => setP({ ...p, activePolicy: e.target.value })}>{p.policies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="text-sm grow">Policy name<input className={input} value={policy.name} maxLength={80} onChange={e => setP({ ...p, policies: p.policies.map(x => x.id === policy.id ? { ...x, name: e.target.value } : x) })} onBlur={() => { if (!policy.name.trim()) setP({ ...p, policies: p.policies.map(x => x.id === policy.id ? { ...x, name: 'Untitled policy' } : x) }) }} /></label>
          <button className="border rounded px-3 py-2 disabled:opacity-40" disabled={p.policies.length >= 8} onClick={() => { const x = { ...policy, id: uid(), name: policy.name + ' (copy)' }; setP({ ...p, policies: [...p.policies, x], activePolicy: x.id }) }}>Copy policy</button>
          <button className="border rounded px-3 py-2 disabled:opacity-40" disabled={p.policies.length <= 1} onClick={() => { if (window.confirm('Delete policy ' + policy.name + '?')) { const rest = p.policies.filter(x => x.id !== policy.id); setP({ ...p, policies: rest, activePolicy: rest[0].id }) } }}>Delete policy</button>
        </div>
        <div className="overflow-x-auto"><table className="w-full mt-3"><thead><tr className="text-left text-slate-300 whitespace-nowrap"><th className="p-1">Criterion</th><th className="px-1">Lower better</th><th className="px-1">Weight</th><th className="px-1">Share</th><th /></tr></thead>
          <tbody>{p.criteria.map(c => <tr key={c.id} className="border-t border-[#3b4c52]">
            <td className="p-1"><input aria-label="Criterion name" className={small + ' w-full'} value={c.name} maxLength={80} onChange={e => setP({ ...p, criteria: p.criteria.map(x => x.id === c.id ? { ...x, name: e.target.value } : x) })} onBlur={() => { if (!c.name.trim()) setP({ ...p, criteria: p.criteria.map(x => x.id === c.id ? { ...x, name: 'Untitled criterion' } : x) }) }} /></td>
            <td className="px-1 text-center"><input aria-label={'Lower is better for ' + c.name} type="checkbox" checked={c.lowerIsBetter} onChange={e => setP({ ...p, criteria: p.criteria.map(x => x.id === c.id ? { ...x, lowerIsBetter: e.target.checked } : x) })} /></td>
            <td className="w-20 px-1"><NumberField hideLabel label={'Weight for ' + c.name} value={weights[c.id] ?? 0} schema={z.number().finite().min(0).max(100)} onCommit={v => setP({ ...p, policies: p.policies.map(x => x.id === policy.id ? { ...x, weights: { ...x.weights, [c.id]: v } } : x) })} /></td>
            <td className="tabular-nums px-1">{(norm[c.id] * 100).toFixed(0)}%</td>
            <td className="whitespace-nowrap px-1"><button className="underline text-xs disabled:opacity-40" disabled={p.criteria.length <= 1} onClick={() => removeCriterion(c.id)}>Remove</button></td></tr>)}</tbody></table></div>
        <button className="border rounded px-3 py-1 mt-2 disabled:opacity-40" disabled={p.criteria.length >= 10} onClick={addCriterion}>Add criterion</button>
        <p className="text-xs text-slate-400 mt-2">Weights are normalised to shares. A lower-is-better criterion (such as cost or risk) is reversed before weighting.</p>
      </div>

      <div className={card}><h3 className="text-lg">Recommended portfolio</h3>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="w-36"><NumberField label="Resource limit" value={p.resourceLimit} schema={z.number().finite().min(0)} onCommit={v => setP({ ...p, resourceLimit: v })} /></div>
          <label className="text-sm w-24">Unit<input className={input} value={p.resourceUnit} maxLength={20} onChange={e => setP({ ...p, resourceUnit: e.target.value })} onBlur={() => { if (!p.resourceUnit.trim()) setP({ ...p, resourceUnit: 'units' }) }} /></label>
        </div>
        {!p.options.length ? <p className="mt-3 text-slate-400">Add options to build a portfolio.</p> : !sel.feasible ? <p className="mt-3 text-amber-300">No option fits within the resource limit and the links.</p> : <>
          <p className="mt-3"><b>{sel.chosen.map(name).join(', ')}</b></p>
          <p className="text-slate-300">Uses {sel.resources} of {p.resourceLimit} {p.resourceUnit} · total weighted score {sel.score.toFixed(2)}</p>
          <ul className="mt-2 space-y-1">{sel.excluded.map(x => <li key={x.id} className="text-slate-400">{name(x.id)}: {x.reason}</li>)}</ul>
          <h4 className="mt-3 font-semibold">Balance of the recommended portfolio by horizon</h4>
          <div className="flex h-4 rounded overflow-hidden mt-1" role="img" aria-label={bal.byHorizon.map(h => `${h.horizon} ${(h.share * 100).toFixed(0)}%`).join(', ')}>{bal.byHorizon.map((h, j) => <div key={h.horizon} style={{ width: h.share * 100 + '%', background: ['#65cdbe', '#f1c57b', '#a78bfa'][j] }} />)}</div>
          <p className="text-xs text-slate-300 mt-1">{bal.byHorizon.map(h => `${h.horizon} ${(h.share * 100).toFixed(0)}% (${h.count})`).join(' · ')}{bal.concentration !== null && ` · concentration index ${bal.concentration.toFixed(2)} (1 means one horizon only)`}</p>
        </>}
        {warnings.map(w => <p key={w} className="text-amber-300 mt-2">{w}</p>)}
        <p className="text-xs text-slate-400 mt-2">Every combination is checked. The recommendation maximises the sum of weighted scores within the limit, so it is a ranking aid over subjective ratings. Resources are the user's estimates.</p>
      </div>
    </div>

    {p.options.length > 0 && <div className={card + ' mt-4 overflow-x-auto'}><h3 className="text-lg">Ranking under “{policy.name}”</h3>
      <table className="w-full min-w-[52rem] mt-2 tabular-nums"><thead><tr className="text-left text-slate-300 whitespace-nowrap"><th className="p-1">Rank</th><th>Option</th><th>Horizon</th><th>Score</th><th>Stated range</th><th>Resources</th><th>Recommended</th><th>Dominated by</th></tr></thead>
        <tbody>{ranked.map(r => { const o = p.options.find(x => x.id === r.id)!; const d = dom.find(x => x.id === r.id); return <tr key={r.id} className={'border-t border-[#3b4c52] ' + (selected === r.id ? 'bg-[#1b262b]' : '')}>
          <td className="p-1">{r.rank}</td><td><button className="underline text-left" onClick={() => setSelected(r.id)}><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: colour(r.id) }} />{r.name}</button></td><td>{o.horizon}</td>
          <td>{r.score.toFixed(2)}</td><td><Range low={r.low} score={r.score} high={r.high} /> <span className="text-xs text-slate-400">{r.low.toFixed(2)}–{r.high.toFixed(2)}</span></td>
          <td>{o.resources} {p.resourceUnit}</td><td>{sel.chosen.includes(r.id) ? 'Yes' : 'No'}</td><td className="text-amber-300">{d ? d.by.map(name).join(', ') : ''}</td></tr> })}</tbody></table>
      {overlap && <p className="text-amber-300 mt-2">The leader's stated range overlaps the runner-up's, so the ranking of the top two is not settled by the ratings given.</p>}
      {dom.length > 0 && <p className="text-xs text-slate-400 mt-1">A dominated option is rated no better on any criterion and worse on at least one than another option, so no weighting policy can rank it above that option.</p>}
    </div>}

    {p.options.length > 1 && <div className={card + ' mt-4'}><h3 className="text-lg">Weight sensitivity</h3>
      <p className="text-xs text-slate-400">Each bar runs one criterion's weight from 0% to 100% while the others keep their relative proportions, and shows which option leads. The marker is the current weight.</p>
      <div className="space-y-3 mt-2">{sens.map(s => { const c = p.criteria.find(x => x.id === s.criterion)!; return <div key={s.criterion}>
        <p>{c.name}: {s.reversals.length ? 'leader changes at ' + s.reversals.map(w => w + '%').join(', ') : 'leader unchanged at every weight'}</p>
        <div className="relative flex h-5 rounded overflow-hidden mt-1" role="img" aria-label={c.name + ': ' + s.points.map(pt => pt.weight + '% ' + pt.leaders.map(name).join(' and ')).join(', ')}>
          {s.points.map(pt => <div key={pt.weight} title={pt.weight + '%: ' + pt.leaders.map(name).join(' / ')} className="h-full grow" style={{ background: pt.leaders.length > 1 ? '#475569' : colour(pt.leaders[0]) }} />)}
          <div className="absolute top-0 bottom-0 w-0.5 bg-white" style={{ left: norm[c.id] * 100 + '%' }} /></div></div> })}</div>
      <p className="text-xs mt-2">{p.options.map(o => <span key={o.id} className="mr-3"><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: colour(o.id) }} />{o.name}</span>)}<span className="mr-3"><span className="inline-block w-2 h-2 rounded-full mr-1 bg-slate-600" />Tie</span></p>
      {p.policies.length > 1 && <><h4 className="font-semibold mt-3">Leader under each policy</h4><ul>{p.policies.map(x => { const r = rank(p.options, p.criteria, x.weights); return <li key={x.id}>{x.name}: {r.filter(y => y.rank === 1).map(y => y.name).join(' / ')}</li> })}</ul></>}
    </div>}

    {current && <div className={card + ' mt-4'}>
      <div className="flex flex-wrap gap-3 items-end">
        <label className="text-sm grow">Option name<input className={input} value={current.name} maxLength={120} onChange={e => setOption({ ...current, name: e.target.value })} onBlur={() => { if (!current.name.trim()) setOption({ ...current, name: 'Untitled option' }) }} /></label>
        <label className="text-sm">Horizon<select className={input} value={current.horizon} onChange={e => setOption({ ...current, horizon: e.target.value as StrategicOption['horizon'] })}>{horizons.map(h => <option key={h}>{h}</option>)}</select></label>
        <div className="w-40"><NumberField label="Resources" suffix={p.resourceUnit} value={current.resources} schema={z.number().finite().min(0)} onCommit={v => setOption({ ...current, resources: v })} /></div>
        <button className="border rounded px-3 py-2" onClick={() => setSelected(null)}>Close</button>
        <button className="border rounded px-3 py-2 text-rose-300" onClick={() => { if (window.confirm('Delete ' + current.name + '?')) { setP({ ...p, options: p.options.filter(o => o.id !== current.id), links: p.links.filter(l => l.a !== current.id && l.b !== current.id) }); setSelected(null) } }}>Delete option</button>
      </div>
      <h4 className="font-semibold mt-3">Ratings</h4>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-1">{p.criteria.map(c => <ScoreEditor key={c.id} criterion={c} score={current.scores[c.id]} onChange={s => setOption({ ...current, scores: { ...current.scores, [c.id]: s } })} />)}</div>
      <p className="text-xs text-slate-400 mt-1">Low and high are the assessor's plausible range for the rating, not a statistical interval.</p>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">{textFields.map(([k, n]) => <label key={k} className="text-sm">{n}<textarea className={input} rows={2} maxLength={k === 'timing' ? 200 : k === 'rationale' || k === 'evidence' ? 2000 : 1000} value={current[k]} onChange={e => setOption({ ...current, [k]: e.target.value })} /></label>)}</div>
      <h4 className="font-semibold mt-3">Links to other options</h4>
      <ul className="mt-1">{p.links.filter(l => l.a === current.id || l.b === current.id).map(l => <li key={l.id}>{name(l.a)} {kindLabel[l.kind]} {name(l.b)} <button className="underline text-xs ml-2" onClick={() => setP({ ...p, links: p.links.filter(x => x.id !== l.id) })}>Remove</button></li>)}</ul>
      {p.options.length > 1 && <div className="flex flex-wrap gap-2 items-end mt-2">
        <span className="pb-2">{current.name}</span>
        <label className="text-sm">Link<select className={input} value={linkDraft.kind} onChange={e => setLinkDraft({ ...linkDraft, kind: e.target.value as LinkKind })}>{linkKinds.map(k => <option key={k} value={k}>{kindLabel[k]}</option>)}</select></label>
        <label className="text-sm">Option<select className={input} value={linkDraft.b} onChange={e => setLinkDraft({ ...linkDraft, b: e.target.value })}><option value="">Choose</option>{p.options.filter(o => o.id !== current.id).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        <button className={primary} disabled={!linkDraft.b || p.links.length >= 60} onClick={() => { setP({ ...p, links: [...p.links, { id: uid(), a: current.id, b: linkDraft.b, kind: linkDraft.kind }] }); setLinkDraft({ ...linkDraft, b: '' }) }}>Add link</button>
      </div>}
      <p className="text-xs text-slate-400 mt-1">Mutually exclusive options are never recommended together; an option that requires another is only recommended with it. Complementary links are recorded for the decision record and do not change the score.</p>
    </div>}
  </section>
}
