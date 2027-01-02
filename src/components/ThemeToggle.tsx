import { useSyncExternalStore } from 'react'
import { Moon, Sun } from 'lucide-react'
import { isDarkAppearance, setAppearance, subscribeAppearance } from '../core/theme'

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribeAppearance, isDarkAppearance, () => false)
  const label = dark ? 'Switch to light appearance' : 'Switch to dark appearance'
  return (
    <button type="button" className="lumina-theme-toggle" title={label} aria-label={label}
      onClick={() => setAppearance(dark ? 'light' : 'dark')}>
      {dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
      <span>{dark ? 'Light' : 'Dark'}</span>
    </button>
  )
}
