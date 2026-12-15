/**
 * Browser storage for rehearsal mode only. Every access is guarded because storage can be unavailable
 * (private windows, blocked site data). Nothing here is suitable for participant data.
 */
const KEY = 'lumina-research-rehearsal-v1'

export function loadState<T>(): T | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function saveState(value: unknown): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function clearState(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    /* storage unavailable */
  }
}
