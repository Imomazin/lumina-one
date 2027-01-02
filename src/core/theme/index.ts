/** Single appearance preference shared by all Lumina One surfaces. */
export type Theme = 'light' | 'dark' | 'system'

const key = 'lumina-appearance'
const event = 'lumina-appearance-change'
export function getStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  try {
    const value = localStorage.getItem(key) || localStorage.getItem('theme')
    if (value === 'light' || value === 'dark' || value === 'system') return value
  } catch { /* Storage may be unavailable in private or restricted sessions. */ }
  return 'light'
}

export function setStoredTheme(theme: Theme): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, theme)
    localStorage.setItem('theme', theme)
  } catch { /* Appearance still works for this session. */ }
}

export function applyTheme(theme: Theme): void {
  if (typeof window === 'undefined') return
  const dark = theme === 'dark' || (theme === 'system' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  window.dispatchEvent(new Event(event))
}

export function initializeTheme(): void { applyTheme(getStoredTheme()) }

export function setAppearance(theme: 'light' | 'dark'): void {
  setStoredTheme(theme)
  applyTheme(theme)
}

export function isDarkAppearance(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
}

export function subscribeAppearance(notify: () => void): () => void {
  const sync = (e: StorageEvent) => {
    if (e.key === key || e.key === 'theme' || e.key === null) applyTheme(getStoredTheme())
  }
  const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : undefined
  const systemChange = () => { if (getStoredTheme() === 'system') applyTheme('system') }
  window.addEventListener(event, notify)
  window.addEventListener('storage', sync)
  media?.addEventListener?.('change', systemChange)
  return () => {
    window.removeEventListener(event, notify)
    window.removeEventListener('storage', sync)
    media?.removeEventListener?.('change', systemChange)
  }
}
