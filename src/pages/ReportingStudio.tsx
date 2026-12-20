import { useState } from 'react'
import { useStrategyStore } from '../store'
import { useWorkspaceRecords } from '../auth/useWorkspaceRecords'
import { dossierAdapter } from './EnterpriseWorkspaceData'
import { currentVersion, type PillarVersion, type StrategyOutput, type RiskOutput, type FinanceOutput } from '../core/pillarOutputs'

function download(name: string, content: string, type: string) { const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) }
function cell(v: unknown) { let s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v as string | number | boolean); if (/^[\s]*[=+@-]/.test(s) && typeof v !== 'number') s = "'" + s; return '"' + s.replace(/"/g, '""') + '"' }
const m = (v: number | null) => v === null ? 'Not defined' : v.toFixed(2)
const basis = (v: PillarVersion | null) => v ? `${v.provenance.state} · ${v.provenance.name} · saved ${new Date(v.provenance.savedAt).toLocaleString('en-GB')}` : 'No saved version for this scenario'

export default function ReportingStudio() {
  const scenario = useStrategyStore(s => s.scenario)
  const { records, ready } = useWorkspaceRecords(dossierAdapter)
  const id = scenario?.id ?? null
  const sv = ready ? currentVersion(records, 'strategy', id) : null
  const rv = ready ? currentVersion(records, 'risk', id) : null
  const fv = ready ? currentVersion(records, 'finance', id) : null
  const s = sv?.output as StrategyOutput | undefined, r = rv?.output as RiskOutput | undefined, f = fv?.output as FinanceOutput | undefined
  const [title, setTitle] = useState('Executive decision briefing'), [notes, setNotes] = useState('')
  const [include, setInclude] = useState({ strategy: true, risk: true, finance: true })
  const unapproved = [sv, rv, fv].filter((v, i) => v && Object.values(include)[i] && v.provenance.state !== 'Approved').length
  const missing = [sv, rv, fv].filter((v, i) => !v && Object.values(include)[i]).length

  const report = { title, scenario, notes, basis: 'Saved Lumina S, R and F versions for the selected scenario',
    strategy: include.strategy && sv ? { provenance: sv.provenance, output: sv.output, memo: sv.memo, sources: sv.sources } : null,
    risk: include.risk && rv ? { provenance: rv.provenance, output: rv.output, memo: rv.memo, sources: rv.sources } : null,
    finance: include.finance && fv ? { provenance: fv.provenance, output: fv.output, memo: fv.memo, sources: fv.sources } : null }

  function csv() {
    const rows: unknown[][] = [['Report', title], ['Scenario', scenario?.name], ['Objective', scenario?.objective], ['Basis', report.basis], ['Notes', notes], [],
      ['KPI', 'Current', 'Target', 'Unit'], ...(scenario?.kpis || []).map(k => [k.name, k.current, k.target, k.unit]), []]
    if (include.strategy) {
      rows.push(['Strategy version', basis(sv)])
      if (s?.ranked.length || !s?.portfolio) rows.push(['Option', 'Attractiveness', 'Capability', 'Feasibility', 'Weighted score (ordinal 1–5)', 'Evidence'], ...(s?.ranked ?? []).map(o => [o.name, o.attractiveness, o.capability, o.feasibility, o.score.toFixed(2), o.evidence]))
      const pf = s?.portfolio
      if (pf) rows.push([], ['Strategic option (policy ' + pf.policy + ')', 'Horizon', 'Score (ordinal 1–5)', 'Stated low', 'Stated high', 'Resources ' + pf.resourceUnit, 'Recommended'], ...pf.ranked.map(o => [o.name, o.horizon, o.score.toFixed(2), o.low.toFixed(2), o.high.toFixed(2), o.resources, pf.chosen.includes(o.name) ? 'Yes' : 'No']), ['Resource limit', pf.resourceLimit], ...pf.dominated.map(d => ['Dominated', d.name + ' by ' + d.by.join('; ')]), ...pf.reversals.map(r => ['Leader changes as weight on ' + r.criterion + ' reaches', r.weights.map(w => w + '%').join('; ')]))
      rows.push([])
    }
    if (include.risk) rows.push(['Risk version', basis(rv)], ['Event', 'Inherent score', 'Residual score', 'Appetite limit', 'Within appetite', 'Controls', 'Verified by user'], ...(r?.bowtieUsed ? [[r.event, r.inherent, r.residual, r.limit, r.withinAppetite ? 'Yes' : 'No', r.controls.total, r.controls.verified]] : []), [], ['Register risk above appetite', 'Title', 'Residual', 'Limit', 'Owner'], ...(r?.register.aboveAppetiteRisks ?? []).map(x => [x.ref, x.title, x.residual, x.limit, x.owner]), [])
    if (include.finance) {
      rows.push(['Finance version', basis(fv)])
      if (f && (f.dcfUsed || (!f.statements && !f.appraisal))) rows.push(['Year', 'Revenue £m', 'EBIT £m', 'Free cash flow £m', 'Present value £m'], ...f.result.rows.map(y => [y.year, y.sales.toFixed(2), y.ebit.toFixed(2), y.fcf.toFixed(2), y.pv.toFixed(2)]), ['NPV including terminal value £m', m(f.result.npv)], ['Five-year IRR %', m(f.result.irr)])
      const st = f?.statements
      if (st) rows.push([], ['Three-statement forecast', st.scenario + ' case ' + st.firstYear + '–' + st.lastYear, st.currency + ' m'], ['Final-year revenue', m(st.finalRevenue)], ['Final-year EBITDA', m(st.finalEbitda)], ['Final-year net income', m(st.finalNetIncome)], ['Closing cash', m(st.finalCash)], ['Closing net debt (negative is net cash)', m(st.finalNetDebt)], ['Enterprise value', m(st.enterpriseValue)], ['Equity value', m(st.equityValue)], ['Balance sheet balances', st.balances ? 'Yes' : 'No'], ['Cash reconciles', st.reconciles ? 'Yes' : 'No'], ...st.warnings.map(w => ['Warning', w]))
      const ap = f?.appraisal
      if (ap) rows.push([], ['Investment (millions)', 'Outlay', 'NPV at ' + ap.discountRate + '%', 'IRR', 'Payback periods', 'Profitability index'], ...ap.projects.map(p => [p.name, m(p.outlay), m(p.npv), p.irr, m(p.payback) + (p.paybackRelapses ? ' then negative again' : ''), m(p.profitabilityIndex)]), ['Capital budget', m(ap.budget)], ['Chosen within budget', ap.chosen.join('; ') || 'None'], ['NPV of chosen', m(ap.totalNpv)])
    }
    download('lumina-executive-report.csv', '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
  }

  return <section className="min-h-full bg-[#10171b] text-[#eeeae2] p-6 md:p-10">
    <style>{'@media print {body * {visibility:hidden!important} #lumina-print,#lumina-print * {visibility:visible!important} #lumina-print {position:absolute;left:0;top:0;width:100%;background:white!important;color:black!important;padding:20px!important} #lumina-print article {break-inside:avoid} .lumina-shell, .lumina-shell main {height:auto!important;overflow:visible!important;display:block!important}}'}</style>
    <header className="rounded-2xl border bg-[#19272b] p-8"><p className="text-xs tracking-widest">LUMINA ONE / EXECUTIVE REPORTING</p><h1 className="text-4xl mt-3">Reporting studio</h1></header>
    <div className="border rounded-xl p-5 mt-6">
      <label>Report title<input value={title} onChange={e => setTitle(e.target.value)} className="block w-full bg-[#19272b] border rounded p-2" /></label>
      <label className="block mt-3">Executive commentary<textarea value={notes} onChange={e => setNotes(e.target.value)} className="block w-full bg-[#19272b] border rounded p-2" /></label>
      <div className="flex flex-wrap gap-4 mt-4">{(['strategy', 'risk', 'finance'] as const).map(k => <label key={k}><input type="checkbox" checked={include[k]} onChange={e => setInclude(v => ({ ...v, [k]: e.target.checked }))} /> {k === 'strategy' ? 'Strategy' : k === 'risk' ? 'Risk' : 'Finance'}</label>)}</div>
      {(unapproved > 0 || missing > 0) && <p role="status" className="mt-4 text-sm text-amber-300">{missing > 0 && `${missing} selected section${missing > 1 ? 's have' : ' has'} no saved version. `}{unapproved > 0 && `${unapproved} section${unapproved > 1 ? 's use versions' : ' uses a version'} awaiting approval.`}</p>}
      <div className="flex flex-wrap gap-3 mt-4"><button onClick={() => window.print()} className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2">Print / save PDF</button><button onClick={csv} className="border rounded px-4 py-2">Excel-compatible CSV</button><button onClick={() => download('lumina-report.json', JSON.stringify({ ...report, exportedAt: new Date().toISOString() }, null, 2), 'application/json')} className="border rounded px-4 py-2">Export evidence JSON</button></div>
    </div>
    <div id="lumina-print" className="bg-white text-slate-900 rounded-xl p-8 mt-6">
      <p className="text-xs tracking-widest">AMBIDEXTERS · LUMINA ONE</p><h2 className="text-3xl mt-4">{title}</h2><p className="mt-3">{scenario?.name || 'No scenario selected'}</p>
      <article className="mt-6"><h3 className="text-xl">Strategic objective</h3><p>{scenario?.objective || 'Not recorded'}</p>{scenario?.assumptions.map((a, j) => <p key={j} className="mt-2">{a}</p>)}<h3 className="text-xl mt-5">Key performance indicators</h3>{scenario?.kpis?.length ? scenario.kpis.map(k => <p key={k.id}>{k.name}: {k.current || 'Not recorded'} / target {k.target} {k.unit || ''}</p>) : <p>None recorded</p>}</article>
      {include.strategy && <article className="mt-6"><h3 className="text-xl">Strategic alternatives</h3><p className="text-xs text-slate-500">{basis(sv)}</p>
        {s ? <>{(s.ranked.length > 0 || !s.portfolio) && <><table className="w-full text-sm mt-2"><thead><tr className="text-left"><th>Option</th><th>Weighted score</th><th>Evidence</th></tr></thead><tbody>{s.ranked.map(o => <tr key={o.id} className="border-t"><td className="py-1">{o.name}</td><td className="tabular-nums">{o.score.toFixed(2)}</td><td>{o.evidence}</td></tr>)}</tbody></table>
          <p className="mt-2 text-sm">Market weight {s.marketWeight}%. {s.reversals.length ? 'Leading option changes at ' + s.reversals.map(w => w + '%').join(', ') + ' market weight.' : 'Leading option is unchanged across all market weights.'} Scores are user-assessed ordinal ratings.</p></>}
          {s.portfolio && (pf => <><h4 className="mt-3 font-semibold">Strategic options under “{pf.policy}”</h4><table className="w-full text-sm mt-2 tabular-nums"><thead><tr className="text-left"><th>Option</th><th>Horizon</th><th>Score</th><th>Stated range</th><th>Resources ({pf.resourceUnit})</th><th>Recommended</th></tr></thead><tbody>{pf.ranked.map(o => <tr key={o.name} className="border-t"><td className="py-1">{o.name}</td><td>{o.horizon}</td><td>{o.score.toFixed(2)}</td><td>{o.low.toFixed(2)}–{o.high.toFixed(2)}</td><td>{o.resources}</td><td>{pf.chosen.includes(o.name) ? 'Yes' : 'No'}</td></tr>)}</tbody></table>
            <p className="mt-2 text-sm">Recommended portfolio within {pf.resourceLimit} {pf.resourceUnit}: {pf.chosen.length ? pf.chosen.join(', ') + ', using ' + pf.resources + ' ' + pf.resourceUnit : 'no option fits the limit and links'}. {pf.dominated.length ? pf.dominated.map(d => d.name + ' is dominated by ' + d.by.join(' and ')).join('; ') + '. ' : ''}{pf.reversals.length ? pf.reversals.map(r => 'The leader changes as the weight on ' + r.criterion + ' reaches ' + r.weights.map(w => w + '%').join(', ')).join('; ') + '.' : 'The leader does not change as any single criterion weight varies.'} Scores are user-assessed ordinal ratings, not probabilities.</p></>)(s.portfolio)}{sv?.memo && <p className="mt-2 whitespace-pre-wrap">{sv.memo}</p>}</> : <p>Not assessed</p>}</article>}
      {include.risk && <article className="mt-6"><h3 className="text-xl">Risk assessment</h3><p className="text-xs text-slate-500">{basis(rv)}</p>
        {r ? <>{r.bowtieUsed && <><p>{r.event || 'Unnamed risk event'}</p><p className="text-sm">Inherent score {r.inherent}, residual score {r.residual}, appetite limit {r.limit}: {r.withinAppetite ? 'within appetite' : 'above appetite'}. {r.controls.verified} of {r.controls.total} controls verified by the user; {r.controls.failed} failed; {r.controls.unowned} without an owner. Scores are ordinal ratings on a 5 × 5 scale and are not loss estimates.</p></>}{r.register.total > 0 && <><h4 className="mt-3 font-semibold">Enterprise risk register</h4><p className="text-sm">{r.register.open} live risks; {r.register.aboveAppetite} above appetite; {r.register.overdueReviews} reviews overdue; {r.register.assuredControls} of {r.register.controls} controls assured.</p>{r.register.aboveAppetiteRisks.length > 0 && <table className="w-full text-sm mt-2 tabular-nums"><thead><tr className="text-left"><th>Ref</th><th>Risk</th><th>Residual</th><th>Limit</th><th>Owner</th></tr></thead><tbody>{r.register.aboveAppetiteRisks.map(x => <tr key={x.ref} className="border-t"><td className="py-1">{x.ref}</td><td>{x.title}</td><td>{x.residual}</td><td>{x.limit}</td><td>{x.owner || 'Unassigned'}</td></tr>)}</tbody></table>}</>}{rv?.memo && <p className="mt-2 whitespace-pre-wrap">{rv.memo}</p>}</> : <p>Not assessed</p>}</article>}
      {include.finance && <article className="mt-6"><h3 className="text-xl">Financial implications</h3><p className="text-xs text-slate-500">{basis(fv)}</p>
        {f ? <>{(f.dcfUsed || (!f.statements && !f.appraisal)) && <><h4 className="mt-3 font-semibold">Five-year cash flow model (£ millions)</h4><table className="w-full text-sm mt-2 tabular-nums"><thead><tr className="text-left"><th>Year</th><th>Revenue</th><th>EBIT</th><th>Free cash flow</th><th>Present value</th></tr></thead><tbody>{f.result.rows.map(y => <tr key={y.year} className="border-t"><td className="py-1">{y.year}</td><td>{y.sales.toFixed(2)}</td><td>{y.ebit.toFixed(2)}</td><td>{y.fcf.toFixed(2)}</td><td>{y.pv.toFixed(2)}</td></tr>)}</tbody></table>
          <p className="mt-2 text-sm">Initial investment {f.inputs.initialInvestment}; NPV through year 5 {m(f.result.explicitNpv)}; terminal present value {m(f.result.terminalPresentValue)}; NPV including terminal value {m(f.result.npv)}; five-year IRR {f.result.irr === null ? 'not defined' : f.result.irr.toFixed(2) + '%'}. Discount rate {f.inputs.discountRate}%, terminal growth {f.inputs.terminalGrowth}%, persistent revenue shock {f.inputs.revenueShock}%. Inputs are user assumptions, not audited accounts.</p></>}
          {f.statements && (st => <><h4 className="mt-3 font-semibold">Three-statement forecast · {st.scenario} case {st.firstYear}–{st.lastYear} ({st.currency} millions)</h4><table className="w-full text-sm mt-2 tabular-nums"><tbody>{([['Final-year revenue', st.finalRevenue], ['Final-year EBITDA', st.finalEbitda], ['Final-year net income', st.finalNetIncome], ['Closing cash', st.finalCash], ['Closing net debt (negative is net cash)', st.finalNetDebt], ['Enterprise value', st.enterpriseValue], ['Equity value (after opening net debt)', st.equityValue]] as [string, number | null][]).map(([n, v]) => <tr key={n} className="border-t"><td className="py-1">{n}</td><td className="text-right">{m(v)}</td></tr>)}</tbody></table>
            <p className="mt-2 text-sm">{st.balances ? 'The balance sheet balances in every year' : 'The balance sheet does not balance'} and {st.reconciles ? 'closing cash reconciles with the cash flow statement.' : 'cash does not reconcile with the cash flow statement.'} Figures are forecasts from user assumptions.</p>{st.warnings.map(w => <p key={w} className="text-sm">{w}</p>)}</>)(f.statements)}
          {f.appraisal && <><h4 className="mt-3 font-semibold">Investment appraisal (millions, discount rate {f.appraisal.discountRate}%)</h4><table className="w-full text-sm mt-2 tabular-nums"><thead><tr className="text-left"><th>Investment</th><th>Outlay</th><th>NPV</th><th>IRR</th><th>Payback</th><th>PI</th></tr></thead><tbody>{f.appraisal.projects.map(p => <tr key={p.name} className="border-t"><td className="py-1">{p.name}</td><td>{m(p.outlay)}</td><td>{m(p.npv)}</td><td>{p.irr}</td><td>{p.payback === null ? 'Not recovered' : p.payback.toFixed(2) + (p.paybackRelapses ? ', then negative again' : '')}</td><td>{m(p.profitabilityIndex)}</td></tr>)}</tbody></table>
            <p className="mt-2 text-sm">Capital budget {m(f.appraisal.budget)}: best combination by NPV is {f.appraisal.chosen.length ? f.appraisal.chosen.join(', ') : 'none'}, spending {m(f.appraisal.spend)} for total NPV {m(f.appraisal.totalNpv)}.</p></>}
          {fv?.memo && <p className="mt-2 whitespace-pre-wrap">{fv.memo}</p>}</> : <p>Not modelled</p>}</article>}
      <article className="mt-6"><h3 className="text-xl">Executive commentary</h3><p className="whitespace-pre-wrap">{notes || 'Not recorded'}</p></article>
    </div>
  </section>
}
