import { useState } from 'react'
import { type ZodTypeAny } from 'zod'
import { NumberField } from './NumberField'
import {
  runStatements, unitSchema, fxSchema, trancheSchema, revolverSchema, covenantsSchema, currencyMix, openingTermDebt, netInvestment,
  type StatementsModel, type StatementsResult, type BusinessUnit, type Tranche, type Revolver, type FxRate,
} from '../core/calc/statements'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const palette = ['#65cdbe', '#f1c57b', '#ff978c', '#9db7ff', '#c9ded7', '#d6a2e8', '#eeeae2', '#7fb3a6']
const fmt = (v: number | null, dp = 1) => v === null ? 'n/a' : Math.abs(v) < 0.05 && dp === 1 ? '0.0' : v < 0 ? '(' + Math.abs(v).toFixed(dp) + ')' : v.toFixed(dp)
type Update = (patch: Partial<StatementsModel>) => void

/** Text input that commits only values its schema accepts. */
function TextField({ label, value, schema, onCommit, upper }: { label: string; value: string; schema: ZodTypeAny; onCommit: (v: string) => void; upper?: boolean }) {
  const [text, setText] = useState(value)
  const [last, setLast] = useState(value)
  const [error, setError] = useState('')
  if (value !== last) { setLast(value); setText(value); setError('') }
  return <label className="text-sm block"><span className="sr-only">{label}</span>
    <input className={input + (error ? ' border-rose-400' : '')} value={text} aria-invalid={!!error} maxLength={upper ? 3 : 60}
      onChange={e => {
        const v = upper ? e.target.value.toUpperCase() : e.target.value
        setText(v)
        const ok = schema.safeParse(v)
        if (ok.success) { setError(''); setLast(v); onCommit(v) } else setError(ok.error.issues[0]?.message ?? 'Invalid value')
      }} />
    {error && <span className="text-xs text-rose-300">{error}</span>}</label>
}

/** Number input where an empty box means no value. */
function OptionalNumber({ label, value, schema, onCommit, placeholder, hideLabel }: { label: string; value: number | null; schema: ZodTypeAny; onCommit: (v: number | null) => void; placeholder?: string; hideLabel?: boolean }) {
  const shown = value === null ? '' : String(value)
  const [text, setText] = useState(shown)
  const [last, setLast] = useState(shown)
  const [error, setError] = useState('')
  if (shown !== last) { setLast(shown); setText(shown); setError('') }
  return <label className="text-sm block"><span className={hideLabel ? 'sr-only' : ''}>{label}</span>
    <input inputMode="decimal" className={input + ' tabular-nums' + (error ? ' border-rose-400' : '')} value={text} placeholder={placeholder} aria-invalid={!!error}
      onChange={e => {
        const t = e.target.value
        setText(t)
        if (t.trim() === '') { setError(''); setLast(''); onCommit(null); return }
        const n = Number(t)
        const ok = Number.isFinite(n) ? schema.safeParse(n) : null
        if (ok?.success) { setError(''); setLast(String(n)); onCommit(n) } else setError('Enter a valid number')
      }} />
    {error && <span className="text-xs text-rose-300">{error}</span>}</label>
}

const unitNumbers: [keyof BusinessUnit, string][] = [['revenue', 'Last actual revenue (m, unit currency)'], ['growth', 'Growth %'], ['grossMargin', 'Gross margin %'], ['opexPct', 'Variable costs % of revenue'], ['netAssets', 'Net assets at opening (m, unit currency)'], ['retained', 'Profit kept each year (m, unit currency)']]

function UnitsEditor({ model, update }: { model: StatementsModel; update: Update }) {
  const units = model.units
  const setUnit = (i: number, patch: Partial<BusinessUnit>) => update({ units: units.map((u, j) => j === i ? { ...u, ...patch } : u) })
  const add = () => update({
    units: [...units, units.length
      ? { name: 'Unit ' + (units.length + 1), currency: model.currency, revenue: 0, growth: 0, grossMargin: model.drivers.grossMargin, opexPct: model.drivers.opexPct, netAssets: 0, retained: 0 }
      : { name: 'Main business', currency: model.currency, revenue: model.drivers.revenue, growth: model.drivers.growth, grossMargin: model.drivers.grossMargin, opexPct: model.drivers.opexPct, netAssets: 0, retained: 0 }],
  })
  const foreign = [...new Set(units.map(u => u.currency).filter(c => c !== model.currency))]
  const unused = model.fx.filter(f => !foreign.includes(f.currency))
  const entryOf = (currency: string): FxRate => model.fx.find(f => f.currency === currency) ?? { currency, rates: [], opening: null, closing: [] }
  const putFx = (next: FxRate) => update({ fx: model.fx.some(f => f.currency === next.currency) ? model.fx.map(f => f.currency === next.currency ? next : f) : [...model.fx, next] })
  const setRate = (currency: string, series: 'rates' | 'closing', t: number, v: number | null) => {
    const entry = entryOf(currency)
    const list = [...entry[series]]
    if (v === null) list.splice(t) // clearing a year clears the years after it
    else list[t] = v
    putFx({ ...entry, [series]: list })
  }
  const yearsShown = Array.from({ length: model.horizon }, (_, t) => t)

  return <details className={card + ' mt-4'} open={units.length > 0}>
    <summary className="cursor-pointer text-lg">Business units and exchange rates · {units.length ? units.length + ' unit' + (units.length > 1 ? 's' : '') : 'single business'}</summary>
    <p className="text-slate-300 mt-2">Each unit forecasts revenue, gross margin and variable costs in its own currency. Net assets at opening are the part of the opening balance sheet the unit holds in its currency, and profit kept is the amount it retains each year rather than remitting; together they are retranslated at closing rates. Fixed costs, capital expenditure, working capital days, tax and financing stay at group level. With units in place they replace the revenue, growth, gross margin and variable cost drivers. Adding the first unit copies those drivers, so the forecast does not change until you edit it.</p>
    {units.length > 0 && <div className="relative overflow-x-auto mt-3"><table className="min-w-[68rem] w-full">
      <thead><tr className="text-left text-slate-300"><th className="p-1">Unit</th><th className="p-1 w-24">Currency</th>{unitNumbers.map(([, n]) => <th key={n} className="p-1 font-normal">{n}</th>)}<th /></tr></thead>
      <tbody>{units.map((u, i) => <tr key={i} className="border-t border-[#3b4c52] align-top">
        <td className="p-1"><TextField label={'Unit ' + (i + 1) + ' name'} value={u.name} schema={unitSchema.shape.name} onCommit={v => setUnit(i, { name: v })} /></td>
        <td className="p-1"><TextField upper label={u.name + ' currency'} value={u.currency} schema={unitSchema.shape.currency} onCommit={v => setUnit(i, { currency: v })} /></td>
        {unitNumbers.map(([k, n]) => <td key={k} className="p-1"><NumberField hideLabel label={u.name + ' ' + n} value={u[k] as number} schema={unitSchema.shape[k]} onCommit={v => setUnit(i, { [k]: v })} /></td>)}
        <td className="p-1"><button className="mt-2 text-rose-300 whitespace-nowrap" onClick={() => update({ units: units.filter((_, j) => j !== i) })}>Remove</button></td>
      </tr>)}</tbody></table></div>}
    <button className="border rounded px-3 py-2 mt-3" disabled={units.length >= 8} onClick={add}>{units.length ? 'Add business unit' : 'Split into business units'}</button>
    {units.length > 0 && <button className="border rounded px-3 py-2 mt-3 ml-2 text-rose-300" onClick={() => { if (window.confirm('Remove every business unit and return to the single set of drivers?')) update({ units: [] }) }}>Remove all units</button>}

    {foreign.length > 0 && <div className="mt-5">
      <h4 className="font-semibold">Exchange rates · {model.currency} per one unit of each currency</h4>
      <p className="text-xs text-slate-400">Average rates translate each year's flows. Closing rates translate the net assets held in each unit at the opening date and each year end; the difference goes to a translation reserve in equity, not profit. A year left blank carries forward the last rate entered. With no closing rates, average rates stand in for them and the status panel says so. Rates are your assumptions; no market source is connected.</p>
      <div className="relative overflow-x-auto"><table className="mt-2 min-w-[40rem]">
        <thead><tr className="text-left text-slate-300 whitespace-nowrap"><th className="p-1">Currency</th><th className="p-1 font-normal">Opening</th>{yearsShown.map(t => <th key={t} className="p-1 font-normal">{model.firstYear + t}</th>)}</tr></thead>
        <tbody>{foreign.flatMap(c => { const e = entryOf(c); return (['rates', 'closing'] as const).map(series => { const list = e[series]; return <tr key={c + series} className={'align-top ' + (series === 'rates' ? 'border-t border-[#3b4c52]' : '')}>
          <th scope="row" className="text-left p-1 whitespace-nowrap">{c} <span className="font-normal text-slate-400">{series === 'rates' ? 'average' : 'closing'}</span></th>
          <td className="p-1 w-28">{series === 'closing' && <OptionalNumber hideLabel label={c + ' opening rate'} value={e.opening} schema={unitRate} onCommit={v => putFx({ ...e, opening: v })} placeholder="Optional" />}</td>
          {yearsShown.map(t => <td key={t} className="p-1 w-28">{t <= list.length
            ? <OptionalNumber hideLabel label={c + (series === 'rates' ? ' rate ' : ' closing rate ') + (model.firstYear + t)} value={list[t] ?? null} schema={unitRate} onCommit={v => setRate(c, series, t, v)} placeholder={series === 'closing' ? (t === 0 ? 'Optional' : 'Carried') : t === 0 ? 'Required' : 'Carried'} />
            : <span className="block p-2 mt-1 text-slate-500 tabular-nums" title="Carried forward">{list.length ? list[list.length - 1] : '–'}</span>}</td>)}
        </tr> }) })}</tbody></table></div>
    </div>}
    {unused.length > 0 && <p className="text-xs text-slate-400 mt-2">Rates kept for currencies no unit uses: {unused.map(f => <button key={f.currency} className="underline ml-2" onClick={() => update({ fx: model.fx.filter(x => x !== f) })}>Remove {f.currency}</button>)}</p>}
  </details>
}
const unitRate = fxSchema.shape.rates.element

const trancheNumbers: [keyof Tranche, string][] = [['opening', 'Opening balance (m)'], ['rate', 'Interest %'], ['annual', 'Annual repayment (m)'], ['maturity', 'Maturity year']]
const revolverNumbers: [keyof Revolver, string, string][] = [['limit', 'Facility limit', 'm'], ['opening', 'Drawn at opening', 'm'], ['rate', 'Interest', '% of opening drawn balance'], ['minCash', 'Minimum cash held', 'm']]

function DebtEditor({ model, update }: { model: StatementsModel; update: Update }) {
  const tranches = model.tranches
  const setTranche = (i: number, patch: Partial<Tranche>) => update({ tranches: tranches.map((t, j) => j === i ? { ...t, ...patch } : t) })
  const add = () => {
    if (tranches.length) return update({ tranches: [...tranches, { name: 'Tranche ' + (tranches.length + 1), opening: 0, rate: model.drivers.interestRate, profile: 'Bullet', annual: 0, maturity: model.firstYear + model.horizon - 1 }] })
    const debt = openingTermDebt(model), rep = model.drivers.repayment
    // Seeded so the forecast is unchanged: the same balance, rate and repayment, maturing when it would be repaid
    update({ tranches: [{ name: 'Term debt', opening: debt, rate: model.drivers.interestRate, profile: 'Amortising', annual: rep, maturity: Math.min(2150, rep > 0 ? model.firstYear + Math.max(0, Math.ceil(debt / rep - 1e-9) - 1) : model.firstYear + model.horizon) }] })
  }
  const termTotal = tranches.reduce((a, t) => a + t.opening, 0)
  const rv = model.revolver
  const cv = model.covenants

  return <details className={card + ' mt-4'} open={tranches.length > 0 || rv !== null || cv.maxLeverage !== null || cv.minInterestCover !== null}>
    <summary className="cursor-pointer text-lg">Debt schedule and covenants · {tranches.length ? tranches.length + ' tranche' + (tranches.length > 1 ? 's' : '') : 'single balance'}{rv ? ' and a revolving facility' : ''}</summary>
    <p className="text-slate-300 mt-2">Amortising tranches repay a fixed amount each year and bullet tranches repay at maturity; any balance left is repaid in full in the maturity year. Interest is charged on each opening balance. With tranches in place, opening debt on the balance sheet is their total and the single debt, interest and repayment drivers are not used. Adding the first tranche copies those drivers.</p>
    {tranches.length > 0 && <div className="relative overflow-x-auto mt-3"><table className="min-w-[52rem] w-full">
      <thead><tr className="text-left text-slate-300"><th className="p-1">Tranche</th><th className="p-1 font-normal">Profile</th>{trancheNumbers.map(([, n]) => <th key={n} className="p-1 font-normal">{n}</th>)}<th /></tr></thead>
      <tbody>{tranches.map((t, i) => <tr key={i} className="border-t border-[#3b4c52] align-top">
        <td className="p-1"><TextField label={'Tranche ' + (i + 1) + ' name'} value={t.name} schema={trancheSchema.shape.name} onCommit={v => setTranche(i, { name: v })} /></td>
        <td className="p-1 min-w-[9.5rem]"><label><span className="sr-only">{t.name} profile</span><select className={input} value={t.profile} onChange={e => setTranche(i, { profile: e.target.value as Tranche['profile'] })}><option>Amortising</option><option>Bullet</option></select></label></td>
        {trancheNumbers.map(([k, n]) => <td key={k} className="p-1"><NumberField hideLabel label={t.name + ' ' + n} value={t[k] as number} schema={trancheSchema.shape[k]} disabled={k === 'annual' && t.profile === 'Bullet'} onCommit={v => setTranche(i, { [k]: v })} /></td>)}
        <td className="p-1"><button className="mt-2 text-rose-300 whitespace-nowrap" onClick={() => update({ tranches: tranches.filter((_, j) => j !== i) })}>Remove</button></td>
      </tr>)}</tbody>
      <tfoot><tr className="border-t border-[#3b4c52]"><th className="text-left p-1" colSpan={2}>Opening term debt</th><td className="p-1 tabular-nums">{fmt(termTotal, 2)}</td><td colSpan={4} /></tr></tfoot></table></div>}
    <button className="border rounded px-3 py-2 mt-3" disabled={tranches.length >= 8} onClick={add}>{tranches.length ? 'Add tranche' : 'Split debt into tranches'}</button>

    <div className="mt-5">
      <label className="flex items-center gap-2"><input type="checkbox" checked={rv !== null} onChange={e => update({ revolver: e.target.checked ? { limit: 0, opening: 0, rate: model.drivers.interestRate, minCash: 0 } : null })} /> <span className="font-semibold">Revolving credit facility</span></label>
      {rv && <><p className="text-xs text-slate-400 mt-1">Draws whatever keeps closing cash at the minimum, up to the limit, and is repaid from any cash above the minimum. Interest is on the opening drawn balance. The opening drawn amount adds to opening debt. Commitment fees are not modelled.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-2">{revolverNumbers.map(([k, n, s]) => <NumberField key={k} label={n} suffix={s} value={rv[k]} schema={revolverSchema.shape[k]} onCommit={v => update({ revolver: { ...rv, [k]: v } })} />)}</div></>}
    </div>

    <div className="mt-5">
      <h4 className="font-semibold">Covenants</h4>
      <p className="text-xs text-slate-400">Tested at each year end on these definitions: net debt (all debt less cash) to EBITDA, and EBITDA to interest expense. Enter the levels and check the definitions against your facility agreement. Leave a box empty for no test.</p>
      <div className="grid sm:grid-cols-2 gap-3 mt-2 max-w-xl">
        <OptionalNumber label="Maximum net debt to EBITDA (x)" value={cv.maxLeverage} schema={covenantsSchema.shape.maxLeverage} onCommit={v => update({ covenants: { ...cv, maxLeverage: v } })} placeholder="No test" />
        <OptionalNumber label="Minimum interest cover (x)" value={cv.minInterestCover} schema={covenantsSchema.shape.minInterestCover} onCommit={v => update({ covenants: { ...cv, minInterestCover: v } })} placeholder="No test" />
      </div>
    </div>
  </details>
}

export function StructureInputs({ model, update }: { model: StatementsModel; update: Update }) {
  return <><UnitsEditor model={model} update={update} /><DebtEditor model={model} update={update} /></>
}

function CurrencyExposure({ model, r, unit }: { model: StatementsModel; r: StatementsResult; unit: string }) {
  const last = r.years[r.years.length - 1]
  const mixes = r.years.map(y => ({ year: y.year, total: y.revenue, mix: currencyMix(y) }))
  const codes = [...new Set(mixes.flatMap(m => m.mix.map(c => c.currency)))]
  const colour = (c: string) => palette[codes.indexOf(c) % palette.length]
  const foreign = codes.some(c => c !== model.currency)
  const shocks = foreign ? [-10, 10].map(s => ({ s, r: runStatements(model, model.scenario, { fxShock: s }) })) : []
  const mixLast = currencyMix(last)
  const contribution = (c: string) => last.segments.filter(s => s.currency === c).reduce((a, s) => a + (s.contribution ?? 0), 0)
  const delta = (a: number | null, b: number | null) => a === null || b === null ? null : a - b
  const invest = netInvestment(model, last)

  return <div className={card + ' mt-4'}>
    <h3 className="text-lg">Business units and currency exposure · {unit}</h3>
    <div className="relative overflow-x-auto mt-2"><table className="w-full min-w-[40rem] tabular-nums">
      <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Revenue in {model.currency} · {r.scenario}</th>{r.years.map(y => <th key={y.year} className="text-right p-1">{y.year}</th>)}</tr></thead>
      <tbody>
        {model.units.map((u, i) => <tr key={i} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{u.name} <span className="text-slate-400">({u.currency})</span></th>
          {r.years.map(y => { const s = y.segments[i]; return <td key={y.year} className={'text-right p-1 ' + (s.revenue === null ? 'text-rose-300' : '')} title={s.rate === null ? 'No exchange rate' : s.rateCarried ? 'Rate carried forward' : undefined}>{s.revenue === null ? 'No rate' : fmt(s.revenue)}{s.rateCarried ? '*' : ''}</td> })}</tr>)}
        <tr className="border-t border-[#3b4c52] font-semibold"><th scope="row" className="text-left p-1">Group revenue</th>{r.years.map(y => <td key={y.year} className="text-right p-1">{fmt(y.revenue)}</td>)}</tr>
        {foreign && <tr className="text-slate-400"><th scope="row" className="text-left p-1 font-normal">Currency effect against first-year rates</th>{r.years.map(y => <td key={y.year} className="text-right p-1">{fmt(y.currencyEffect)}</td>)}</tr>}
        {model.units.map((u, i) => <tr key={'c' + i} className="border-t border-[#3b4c52] text-slate-300"><th scope="row" className="text-left p-1 font-normal">{u.name} contribution</th>{r.years.map(y => <td key={y.year} className="text-right p-1">{fmt(y.segments[i].contribution)}</td>)}</tr>)}
      </tbody></table></div>
    <p className="text-xs text-slate-400 mt-1">Contribution is gross profit less variable costs, before group fixed costs. * rate carried forward from an earlier year.</p>

    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <figure>
        <figcaption className="font-semibold">Revenue by currency, share of each year</figcaption>
        <svg viewBox={`0 0 400 ${mixes.length * 26 + 6}`} className="w-full mt-2" role="img" aria-label={'Revenue share by currency: ' + mixes.map(m => m.year + ' ' + m.mix.map(c => c.currency + ' ' + (m.total > 0 ? (c.revenue / m.total * 100).toFixed(0) : '0') + '%').join(', ')).join('; ')}>
          {mixes.map((m, j) => { let x = 50; return <g key={m.year}>
            <text x="0" y={j * 26 + 19} fill="#cbd5e1" fontSize="12">{m.year}</text>
            {m.mix.map(c => { const w = m.total > 0 ? c.revenue / m.total * 345 : 0; const el = <rect key={c.currency} x={x} y={j * 26 + 5} width={Math.max(0, w)} height="18" fill={colour(c.currency)}><title>{c.currency} {(c.revenue / m.total * 100).toFixed(1)}%</title></rect>; x += w; return el })}
          </g> })}
        </svg>
        <div className="flex flex-wrap gap-3 text-xs mt-1">{codes.map(c => <span key={c}><span className="inline-block w-3 h-3 mr-1 align-middle" style={{ background: colour(c) }} />{c}</span>)}</div>
      </figure>
      <div>
        <table className="w-full tabular-nums text-sm"><caption className="text-left font-semibold">Final year {last.year}</caption>
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Currency</th><th className="text-right p-1">Revenue</th><th className="text-right p-1">Share</th><th className="text-right p-1">Contribution</th></tr></thead>
          <tbody>{mixLast.map(c => <tr key={c.currency} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{c.currency}{c.currency === model.currency ? ' (reporting)' : ''}</th><td className="text-right p-1">{fmt(c.revenue)}</td><td className="text-right p-1">{last.revenue > 0 ? (c.revenue / last.revenue * 100).toFixed(1) + '%' : 'n/a'}</td><td className="text-right p-1">{fmt(contribution(c.currency))}</td></tr>)}</tbody></table>
        {foreign && <table className="w-full tabular-nums text-sm mt-4"><caption className="text-left font-semibold">Every foreign rate moved by 10%</caption>
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Change against the {r.scenario.toLowerCase()} case</th>{shocks.map(x => <th key={x.s} className="text-right p-1">{x.s > 0 ? '+' : ''}{x.s}%</th>)}</tr></thead>
          <tbody>
            <tr className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">Final-year revenue</th>{shocks.map(x => <td key={x.s} className="text-right p-1">{fmt(x.r.years[x.r.years.length - 1].revenue - last.revenue)}</td>)}</tr>
            <tr className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">Final-year EBITDA</th>{shocks.map(x => <td key={x.s} className="text-right p-1">{fmt(x.r.years[x.r.years.length - 1].ebitda - last.ebitda)}</td>)}</tr>
            <tr className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">Enterprise value</th>{shocks.map(x => <td key={x.s} className="text-right p-1">{fmt(delta(x.r.valuation.enterpriseValue, r.valuation.enterpriseValue))}</td>)}</tr>
          </tbody></table>}
        {foreign && <p className="text-xs text-slate-400 mt-1">A positive move means each foreign currency buys 10% more {model.currency}. Group fixed costs and debt are in {model.currency}.</p>}
      </div>
    </div>
    {invest.length > 0 && <div className="mt-4">
      <h4 className="font-semibold">Foreign net assets and translation reserve</h4>
      <div className="relative overflow-x-auto"><table className="w-full min-w-[40rem] tabular-nums text-sm mt-1">
        <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">{model.currency} m · {r.scenario}</th>{r.years.map(y => <th key={y.year} className="text-right p-1">{y.year}</th>)}</tr></thead>
        <tbody>
          {model.units.map((u, i) => u.currency !== model.currency && (u.netAssets !== 0 || u.retained !== 0) ? <tr key={i} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{u.name} net assets <span className="text-slate-400">({u.currency} {fmt(last.segments[i].netAssetsLocal)} by {last.year})</span></th>
            {r.years.map(y => <td key={y.year} className="text-right p-1">{fmt(y.segments[i].netAssets)}</td>)}</tr> : null)}
          <tr className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">Translation difference for the year</th>{r.years.map(y => <td key={y.year} className={'text-right p-1 ' + (y.translationDifference < -0.005 ? 'text-rose-300' : '')}>{fmt(y.translationDifference, 2)}</td>)}</tr>
          <tr className="border-t border-[#3b4c52] font-semibold"><th scope="row" className="text-left p-1">Translation reserve</th>{r.years.map(y => <td key={y.year} className="text-right p-1">{fmt(y.translationReserve, 2)}</td>)}</tr>
        </tbody></table></div>
      <table className="w-full max-w-xl tabular-nums text-sm mt-3"><caption className="text-left font-semibold">Equity effect of a 10% move in the closing rate at the end of {last.year}</caption>
        <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Currency</th><th className="text-right p-1">Net assets</th><th className="text-right p-1">−10%</th><th className="text-right p-1">+10%</th></tr></thead>
        <tbody>{invest.map(x => <tr key={x.currency} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{x.currency} <span className="text-slate-400">({x.currency} {fmt(x.local)})</span></th><td className="text-right p-1">{fmt(x.translated)}</td><td className="text-right p-1">{fmt(-x.translated * 0.1)}</td><td className="text-right p-1">{fmt(x.translated * 0.1)}</td></tr>)}</tbody></table>
      <p className="text-xs text-slate-400 mt-1">Closing rate method: each year the opening net assets are retranslated from the previous closing rate to the new one, and the profit kept moves from the average rate to the closing rate. The difference goes to equity and leaves profit, cash and enterprise value unchanged. Net assets of a unit in {model.currency} carry no translation. The reserve shown is the movement since the opening balance sheet; any reserve already in opening equity is not separated.</p>
    </div>}
  </div>
}

function DebtProfile({ r, unit }: { r: StatementsResult; unit: string }) {
  const term = r.debt.filter(l => l.kind !== 'Revolving')
  const rvLine = r.debt.find(l => l.kind === 'Revolving')
  const lastYear = r.years[r.years.length - 1].year
  const cols = [...r.years.map((y, j) => ({ label: String(y.year), parts: term.map(l => l.repayments[j]) })), { label: 'After ' + lastYear, parts: term.map(l => l.afterHorizon) }]
  const hi = Math.max(1e-9, ...cols.map(c => c.parts.reduce((a, v) => a + v, 0)))
  const w = 560 / cols.length
  const tests = (['Net debt to EBITDA', 'Interest cover'] as const).filter(t => r.years[0]?.covenants.some(c => c.test === t))

  return <div className={card + ' mt-4'}>
    <h3 className="text-lg">Debt maturity and covenants · {unit}</h3>
    <div className="grid lg:grid-cols-2 gap-4 mt-2">
      <figure>
        <figcaption className="font-semibold">Scheduled term debt repayments</figcaption>
        <svg viewBox="0 0 600 200" className="w-full mt-2" role="img" aria-label={'Scheduled repayments: ' + cols.map(c => c.label + ' ' + c.parts.reduce((a, v) => a + v, 0).toFixed(1)).join(', ')}>
          <line x1="30" x2="595" y1="170" y2="170" stroke="#ffffff55" />
          {cols.map((c, j) => { let y = 170; const total = c.parts.reduce((a, v) => a + v, 0); return <g key={c.label}>
            {c.parts.map((v, k) => { const h = v / hi * 140; y -= h; return v > 0 ? <rect key={k} x={35 + j * w + w * 0.15} width={w * 0.7} y={y} height={h} fill={palette[k % palette.length]} opacity={j === cols.length - 1 ? 0.55 : 1}><title>{term[k].name} {v.toFixed(2)}</title></rect> : null })}
            {total > 0 && <text x={35 + j * w + w / 2} y={y - 5} textAnchor="middle" fill="#eeeae2" fontSize="11">{fmt(total)}</text>}
            <text x={35 + j * w + w / 2} y="188" textAnchor="middle" fill="#cbd5e1" fontSize="11">{c.label}</text></g> })}
        </svg>
        <div className="flex flex-wrap gap-3 text-xs mt-1">{term.map((l, k) => <span key={l.name + k}><span className="inline-block w-3 h-3 mr-1 align-middle" style={{ background: palette[k % palette.length] }} />{l.name}</span>)}</div>
      </figure>
      <div className="relative overflow-x-auto"><table className="w-full min-w-[28rem] tabular-nums text-sm">
        <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Closing balance</th><th className="text-right p-1">Opening</th>{r.years.map(y => <th key={y.year} className="text-right p-1">{y.year}</th>)}</tr></thead>
        <tbody>
          {[...term, ...(rvLine ? [rvLine] : [])].map((l, k) => <tr key={l.name + k} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{l.name} <span className="text-slate-400">{l.kind === 'Revolving' ? l.rate + '%' : `${l.kind.toLowerCase()}, ${l.rate}%${l.maturity !== null ? ', ' + l.maturity : ''}`}</span></th>
            <td className="text-right p-1">{fmt(l.opening)}</td>{l.closing.map((v, j) => <td key={j} className="text-right p-1">{fmt(v)}</td>)}</tr>)}
          <tr className="border-t border-[#3b4c52] font-semibold"><th scope="row" className="text-left p-1">Total debt</th><td className="text-right p-1">{fmt(r.debt.reduce((a, l) => a + l.opening, 0))}</td>{r.years.map(y => <td key={y.year} className="text-right p-1">{fmt(y.debt)}</td>)}</tr>
          <tr className="text-slate-400"><th scope="row" className="text-left p-1 font-normal">Interest expense</th><td />{r.years.map(y => <td key={y.year} className="text-right p-1">{fmt(y.interestExpense)}</td>)}</tr>
        </tbody></table></div>
    </div>
    {tests.length > 0 && <div className="relative overflow-x-auto mt-4"><table className="w-full min-w-[40rem] tabular-nums text-sm">
      <caption className="text-left font-semibold">Covenant tests · {r.scenario} case</caption>
      <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Test</th>{r.years.map(y => <th key={y.year} className="text-right p-1">{y.year}</th>)}</tr></thead>
      <tbody>{tests.map(t => { const limit = r.years[0].covenants.find(c => c.test === t)?.limit; return <tr key={t} className="border-t border-[#3b4c52] align-top">
        <th scope="row" className="text-left p-1 font-normal">{t} <span className="text-slate-400">({t === 'Interest cover' ? 'at least ' : 'at most '}{limit}x)</span></th>
        {r.years.map(y => { const c = y.covenants.find(x => x.test === t); return <td key={y.year} className={'text-right p-1 ' + (c?.status === 'Breach' ? 'text-rose-300' : c?.status === 'Not tested' ? 'text-slate-400' : '')}>
          <span className="block">{c?.status}{c?.actual !== null && c?.actual !== undefined ? ' ' + c.actual.toFixed(2) + 'x' : ''}</span>
          {c && c.headroom !== null && c.status === 'Pass' && <span className="block text-xs text-slate-400">EBITDA headroom {c.headroom.toFixed(0)}%</span>}</td> })}</tr> })}</tbody></table>
      <p className="text-xs text-slate-400 mt-1">Headroom is the fall in EBITDA, holding debt, cash and interest unchanged, that would bring the ratio to its limit. With EBITDA at or below zero, leverage is a breach whenever there is net debt.</p></div>}
  </div>
}

export function StructureOutputs({ model, r, unit }: { model: StatementsModel; r: StatementsResult; unit: string }) {
  const debt = model.tranches.length > 0 || model.revolver !== null || model.covenants.maxLeverage !== null || model.covenants.minInterestCover !== null
  return <>{model.units.length > 0 && <CurrencyExposure model={model} r={r} unit={unit} />}{debt && <DebtProfile r={r} unit={unit} />}</>
}
