/**
 * Checks that figures in an assistant answer can be traced to a tool result or
 * to the person's own question. Figures that cannot be traced are reported to
 * the person beside the answer, so an invented number is visible.
 *
 * Skipped: years, ISO dates, record references such as R-001, citation paths,
 * and small whole numbers up to 10 (list positions, counts, ordinal ratings).
 */

function collect(value: unknown, into: number[]): void {
  if (typeof value === 'number' && Number.isFinite(value)) into.push(value)
  else if (typeof value === 'string') for (const x of numbersIn(value)) into.push(x.value)
  else if (Array.isArray(value)) for (const v of value) collect(v, into)
  else if (value && typeof value === 'object') for (const v of Object.values(value)) collect(v, into)
}

interface Found { text: string; value: number; decimals: number; percent: boolean }

const NUMBER = /(?<![\w/.-])[-−]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?/g

export function numbersIn(text: string): Found[] {
  const cleaned = text
    .replace(/dossier\/[\w-]+\/version\/[\w-]+/g, ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?\b/g, ' ')
    .replace(/\b[A-Z]{1,4}-\d+\b/g, ' ')
  const out: Found[] = []
  for (const m of cleaned.matchAll(NUMBER)) {
    const raw = m[0]
    const percent = raw.endsWith('%')
    const digits = raw.replace(/[%,]/g, '').replace('−', '-')
    const value = Number(digits)
    if (!Number.isFinite(value)) continue
    const decimals = digits.includes('.') ? digits.split('.')[1].length : 0
    out.push({ text: raw, value, decimals, percent })
  }
  return out
}

const matches = (x: Found, v: number) => {
  const tol = 0.5 * 10 ** -x.decimals + 1e-9
  const candidates = [v, -v, v * 100, -v * 100]
  // A whole number may be a rounded larger value, for example "2" from 1.96. Only allow this for values written with no decimals.
  return candidates.some(c => Math.abs(c - x.value) <= tol || (x.decimals === 0 && Math.abs(c - x.value) < 0.5 + 1e-9 && Math.abs(x.value) >= 1))
}

/** Figures in `answer` that do not match any figure in the sources. */
export function untracedFigures(answer: string, sources: unknown[]): string[] {
  const known: number[] = []
  for (const s of sources) collect(s, known)
  const flagged = new Set<string>()
  for (const x of numbersIn(answer)) {
    if (!x.percent && x.decimals === 0 && Math.abs(x.value) <= 10) continue
    if (!x.percent && x.decimals === 0 && x.value >= 1900 && x.value <= 2100) continue
    if (!known.some(v => matches(x, v))) flagged.add(x.text)
  }
  return [...flagged]
}
