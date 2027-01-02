/** Every engine function returns a typed result with an explicit status instead of NaN, Infinity or a silent default. */
export type EngineResult<T> =
  | { status: 'ok'; value: T; warnings: string[] }
  | { status: 'invalid'; reason: string }
  | { status: 'undefined'; reason: string }

export const ok = <T>(value: T, warnings: string[] = []): EngineResult<T> => ({ status: 'ok', value, warnings })
export const invalid = <T>(reason: string): EngineResult<T> => ({ status: 'invalid', reason })
export const undef = <T>(reason: string): EngineResult<T> => ({ status: 'undefined', reason })

export function isFiniteArray(xs: readonly number[]): boolean {
  return xs.every((x) => typeof x === 'number' && Number.isFinite(x))
}
