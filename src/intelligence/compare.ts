/**
 * Multi-market comparison for the market observatory (brief §7.3).
 *
 * Works on published series as returned by the intelligence proxy. Nothing is
 * filled in: a market with no observation in the period is reported as such,
 * and data quality is described from coverage, recency and provider notes.
 */
import type { Series } from './data'

/** ISO 3166-1 numeric codes (as used by Natural Earth) and approximate capital coordinates for the observatory's markets. */
export const geo: Record<string, { numeric: string; lat: number; lon: number }> = {
  GBR: { numeric: '826', lat: 51.5, lon: -0.1 }, USA: { numeric: '840', lat: 38.9, lon: -77.0 }, DEU: { numeric: '276', lat: 52.5, lon: 13.4 }, FRA: { numeric: '250', lat: 48.9, lon: 2.4 },
  NGA: { numeric: '566', lat: 9.1, lon: 7.5 }, ZAF: { numeric: '710', lat: -25.7, lon: 28.2 }, IND: { numeric: '356', lat: 28.6, lon: 77.2 }, CHN: { numeric: '156', lat: 39.9, lon: 116.4 },
  ARE: { numeric: '784', lat: 24.5, lon: 54.4 }, JPN: { numeric: '392', lat: 35.7, lon: 139.7 }, CAN: { numeric: '124', lat: 45.4, lon: -75.7 }, SGP: { numeric: '702', lat: 1.35, lon: 103.8 },
  BRA: { numeric: '076', lat: -15.8, lon: -47.9 }, KEN: { numeric: '404', lat: -1.3, lon: 36.8 }, SAU: { numeric: '682', lat: 24.7, lon: 46.7 }, AUS: { numeric: '036', lat: -35.3, lon: 149.1 },
  GHA: { numeric: '288', lat: 5.6, lon: -0.2 }, NLD: { numeric: '528', lat: 52.4, lon: 4.9 }, KOR: { numeric: '410', lat: 37.6, lon: 127.0 }, MEX: { numeric: '484', lat: 19.4, lon: -99.1 },
}

export interface MarketRow {
  country: string
  /** Value in the chosen map year, or null when not published for that year. */
  atYear: number | null
  first: { year: string; value: number } | null
  last: { year: string; value: number } | null
  change: number | null
  coverage: number
  expected: number
  quality: string[]
  periodLabel: string
}

export function compareMarkets(series: Series[], from: number, to: number, mapYear: number, now = new Date()): MarketRow[] {
  const expected = to - from + 1
  return series.map(s => {
    const inPeriod = s.points.filter(p => Number(p.year) >= from && Number(p.year) <= to)
    const first = inPeriod[0] ?? null, last = inPeriod[inPeriod.length - 1] ?? null
    const quality: string[] = []
    if (!inPeriod.length) quality.push('No observations in the period')
    else if (inPeriod.length < expected) quality.push(`${expected - inPeriod.length} of ${expected} years missing`)
    const latestYear = s.points.length ? Number(s.points[s.points.length - 1].year) : null
    if (latestYear !== null && now.getUTCFullYear() - latestYear >= 3) quality.push(`Latest observation ${latestYear}`)
    if (s.provider === 'imf' && last && Number(last.year) >= now.getUTCFullYear()) quality.push('Includes IMF projections for the current year or later')
    if (/^(PV|RQ|RL)\.EST$/.test(s.indicator)) quality.push('Governance estimate with a margin of error; small differences are not meaningful')
    const at = s.points.find(p => Number(p.year) === mapYear)?.value ?? null
    return {
      country: s.country, atYear: at, first, last, change: first && last && first !== last ? last.value - first.value : null,
      coverage: inPeriod.length, expected, quality, periodLabel: first && last ? (first.year === last.year ? first.year : first.year + '–' + last.year) : 'none',
    }
  })
}

/** Equal-interval classes over the values present; returns the class index (0 to n-1) for a value. */
export function classes(values: number[], n = 5): { breaks: number[]; classOf: (v: number) => number } {
  const lo = Math.min(...values), hi = Math.max(...values)
  const step = (hi - lo) / n || 1
  const breaks = Array.from({ length: n + 1 }, (_, i) => lo + i * step)
  return { breaks, classOf: v => Math.min(n - 1, Math.max(0, Math.floor((v - lo) / step))) }
}

/** Equirectangular projection of [lon, lat] into a width × height box. */
export const project = (lon: number, lat: number, w: number, h: number): [number, number] => [(lon + 180) / 360 * w, (90 - lat) / 180 * h]

/** SVG path for polygon rings. Longitudes are unwrapped so a ring crossing the antimeridian stays continuous; the SVG box clips the overhang. */
export function ringsToPath(rings: number[][][], w: number, h: number): string {
  let d = ''
  for (const ring of rings) {
    let prev: number | null = null
    ring.forEach(([lon0, lat], i) => {
      let lon = lon0
      if (prev !== null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360 }
      const [x, y] = project(lon, lat, w, h)
      d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1)
      prev = lon
    })
    d += 'Z'
  }
  return d
}
