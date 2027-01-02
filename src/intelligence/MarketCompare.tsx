import { useEffect, useState } from 'react'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import type { Feature, Geometry } from 'geojson'
import { request, markets, marketName, download, type Series } from './data'
import { compareMarkets, classes, geo, project, ringsToPath } from './compare'

const indicators = [
  { id: 'NY.GDP.MKTP.KD.ZG', name: 'GDP growth', unit: '%', source: 'World Bank, World Development Indicators', higherBetter: true },
  { id: 'FP.CPI.TOTL.ZG', name: 'Inflation', unit: '%', source: 'World Bank, World Development Indicators', higherBetter: false },
  { id: 'SL.UEM.TOTL.ZS', name: 'Unemployment (labour market)', unit: '%', source: 'World Bank, World Development Indicators (ILO modelled estimate)', higherBetter: false },
  { id: 'NE.TRD.GNFS.ZS', name: 'Trade / GDP (trade exposure)', unit: '%', source: 'World Bank, World Development Indicators', higherBetter: null },
  { id: 'BX.KLT.DINV.WD.GD.ZS', name: 'FDI inflows / GDP (entry conditions)', unit: '%', source: 'World Bank, World Development Indicators', higherBetter: null },
  { id: 'RQ.EST', name: 'Regulatory quality', unit: '', source: 'World Bank, Worldwide Governance Indicators', higherBetter: true },
  { id: 'RL.EST', name: 'Rule of law', unit: '', source: 'World Bank, Worldwide Governance Indicators', higherBetter: true },
  { id: 'PV.EST', name: 'Political stability', unit: '', source: 'World Bank, Worldwide Governance Indicators', higherBetter: true },
]
/** Sequential palette (light to dark) that stays distinguishable without colour on hover text and in the table. */
const ramp = ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a']
const W = 720, H = 360
type Shape = { id: string; d: string }

function WorldMap({ rows, unit, year }: { rows: ReturnType<typeof compareMarkets>; unit: string; year: number }) {
  const [shapes, setShapes] = useState<Shape[] | null>(null)
  useEffect(() => {
    let live = true
    void import('world-atlas/countries-110m.json').then(m => {
      const topo = (m.default ?? m) as unknown as Topology<{ countries: GeometryCollection }>
      const fc = feature(topo, topo.objects.countries) as unknown as { features: Feature<Geometry>[] }
      const out = fc.features.map(f => {
        const g = f.geometry, rings = g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []
        return { id: String(f.id), d: ringsToPath(rings, W, H) }
      })
      if (live) setShapes(out)
    })
    return () => { live = false }
  }, [])
  const valued = rows.filter(r => r.atYear !== null)
  const cls = valued.length ? classes(valued.map(r => r.atYear!), Math.min(5, valued.length)) : null
  const byNumeric = new Map(rows.map(r => [geo[r.country].numeric, r]))
  const colourOf = (v: number | null) => v === null || !cls ? '#475569' : ramp[cls.classOf(v)]
  if (!shapes) return <p role="status" className="text-slate-400">Loading map…</p>
  return <figure>
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Map of ${rows.length} selected markets for ${year}. ${valued.length} have a published value; the table below lists them.`}>
      <rect width={W} height={H} fill="#0b1215" />
      {shapes.map(s => { const r = byNumeric.get(s.id); return <path key={s.id} d={s.d} fill={r ? colourOf(r.atYear) : '#1e293b'} stroke="#0b1215" strokeWidth={0.4}>{r && <title>{`${marketName(r.country)}: ${r.atYear === null ? 'no value for ' + year : r.atYear.toFixed(2) + unit}`}</title>}</path> })}
      {rows.filter(r => r.country === 'SGP').map(r => { const [x, y] = project(geo.SGP.lon, geo.SGP.lat, W, H); return <circle key="sgp" cx={x} cy={y} r={4} fill={colourOf(r.atYear)} stroke="#f8fafc"><title>{`Singapore: ${r.atYear === null ? 'no value for ' + year : r.atYear.toFixed(2) + unit}`}</title></circle> })}
    </svg>
    <figcaption className="flex flex-wrap gap-3 text-xs text-slate-300 mt-2">
      {cls && ramp.slice(0, cls.breaks.length - 1).map((c, i) => <span key={c} className="flex items-center gap-1"><span className="inline-block w-4 h-3" style={{ background: c }} />{cls.breaks[i].toFixed(1)} to {cls.breaks[i + 1].toFixed(1)}{unit}</span>)}
      <span className="flex items-center gap-1"><span className="inline-block w-4 h-3" style={{ background: '#475569' }} />Selected, no value for {year}</span>
      <span className="flex items-center gap-1"><span className="inline-block w-4 h-3" style={{ background: '#1e293b' }} />Not selected</span>
      <span>Equal-interval classes over the selected markets. Boundaries: Natural Earth (public domain), simplified.</span>
    </figcaption>
  </figure>
}

export default function MarketCompare() {
  const thisYear = new Date().getUTCFullYear()
  const [selected, setSelected] = useState<string[]>(['GBR', 'USA', 'DEU', 'NGA', 'IND', 'BRA'])
  const [indicator, setIndicator] = useState(indicators[0].id)
  const [from, setFrom] = useState(thisYear - 10)
  const [to, setTo] = useState(thisYear - 1)
  const [mapYear, setMapYear] = useState(thisYear - 2)
  const [series, setSeries] = useState<Series[]>([])
  const [failed, setFailed] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const meta = indicators.find(i => i.id === indicator)!
  useEffect(() => {
    if (!selected.length) { setSeries([]); setFailed([]); return }
    const c = new AbortController(); setBusy(true)
    void Promise.allSettled(selected.map(country => request<Series>({ provider: 'worldbank', country, indicator }, c.signal))).then(rs => {
      if (c.signal.aborted) return
      setSeries(rs.flatMap(r => r.status === 'fulfilled' ? [r.value] : []))
      setFailed(selected.filter((_, i) => rs[i].status === 'rejected')); setBusy(false)
    })
    return () => c.abort()
  }, [selected, indicator])
  const rows = compareMarkets(series, Math.min(from, to), Math.max(from, to), mapYear).sort((a, b) => (b.atYear ?? -Infinity) - (a.atYear ?? -Infinity))
  const published = [...new Set(series.map(s => s.published).filter(Boolean))].sort().pop()
  const retrieved = series.map(s => s.retrievedAt).sort()[0]
  const years = Array.from({ length: 30 }, (_, i) => thisYear - i)
  const fmt = (v: number | null) => v === null ? '—' : v.toFixed(2) + meta.unit

  return <section className="observatory-panel" aria-labelledby="mc-title">
    <div className="obs-panel-head"><div><div className="obs-eyebrow">Multi-market comparison</div><h2 id="mc-title">{meta.name}</h2></div></div>
    <div className="obs-filter-grid">
      <label>Indicator<select value={indicator} onChange={e => setIndicator(e.target.value)}>{indicators.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
      <label>From<select value={from} onChange={e => setFrom(Number(e.target.value))}>{years.map(y => <option key={y}>{y}</option>)}</select></label>
      <label>To<select value={to} onChange={e => setTo(Number(e.target.value))}>{years.map(y => <option key={y}>{y}</option>)}</select></label>
      <label>Map year<select value={mapYear} onChange={e => setMapYear(Number(e.target.value))}>{years.map(y => <option key={y}>{y}</option>)}</select></label>
    </div>
    <fieldset className="mt-3"><legend className="text-sm">Markets ({selected.length} of {markets.length}, up to 10)</legend>
      <div className="flex flex-wrap gap-2 mt-1">{markets.map(([id, name]) => <label key={id} className="text-sm flex items-center gap-1"><input type="checkbox" checked={selected.includes(id)} disabled={!selected.includes(id) && selected.length >= 10} onChange={e => setSelected(s => e.target.checked ? [...s, id] : s.filter(x => x !== id))} />{name}</label>)}</div></fieldset>
    {busy && <p className="obs-loading" role="status">Retrieving published observations…</p>}
    {failed.length > 0 && <p className="obs-error" role="alert">Not retrieved: {failed.map(marketName).join(', ')}. They are left out rather than estimated.</p>}
    {!busy && rows.length > 0 && <>
      <WorldMap rows={rows} unit={meta.unit} year={mapYear} />
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Market comparison table"><table className="w-full text-sm tabular-nums mt-3">
        <caption className="text-left text-xs pb-2">Sorted by value in {mapYear}. Change is last minus first observation in the period.{meta.higherBetter === null ? ' Higher is neither better nor worse in itself for this indicator.' : ''}</caption>
        <thead><tr className="text-left"><th>Market</th><th className="text-right">{mapYear}</th><th className="text-right">First in period</th><th className="text-right">Last in period</th><th className="text-right">Change</th><th className="text-right">Coverage</th><th>Data quality</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.country} className="border-t border-slate-700"><td className="py-1">{marketName(r.country)}</td><td className="text-right">{fmt(r.atYear)}</td><td className="text-right">{r.first ? `${fmt(r.first.value)} (${r.first.year})` : '—'}</td><td className="text-right">{r.last ? `${fmt(r.last.value)} (${r.last.year})` : '—'}</td><td className="text-right">{r.change === null ? '—' : (r.change > 0 ? '+' : '') + r.change.toFixed(2)}</td><td className="text-right">{r.coverage}/{r.expected}</td><td className="text-xs">{r.quality.join('; ') || 'Complete for the period'}</td></tr>)}</tbody></table></div>
      <p className="text-xs text-slate-400 mt-2">Source: {meta.source}. {published ? `Provider last updated ${published}. ` : ''}Reporting period {Math.min(from, to)} to {Math.max(from, to)}. Retrieved {retrieved ? new Date(retrieved).toLocaleString('en-GB') : '—'}. Series links: {series.map(s => <a key={s.country} className="underline mr-1" href={s.url} target="_blank" rel="noreferrer">{s.country}</a>)}</p>
      <button className="obs-secondary mt-2" onClick={() => download('lumina-market-comparison.csv', 'Country,Indicator,Year,Value,Source,Published,RetrievedAt,Quality\n' + series.flatMap(s => { const q = rows.find(r => r.country === s.country)?.quality.join('; ') ?? ''; return s.points.filter(p => Number(p.year) >= Math.min(from, to) && Number(p.year) <= Math.max(from, to)).map(p => [s.country, s.indicator, p.year, p.value, s.url, s.published ?? '', s.retrievedAt, q].map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')) }).join('\n'), 'text/csv')}>Export comparison CSV</button>
    </>}
  </section>
}
