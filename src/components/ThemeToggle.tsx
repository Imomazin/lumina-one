import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../modules/risk/contexts/ThemeContext'
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme !== 'light'
  return <button type="button" className="icon-button" title={dark ? 'Switch to light theme' : 'Switch to dark theme'} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(dark ? 'light' : 'black')}>
    {dark ? <Sun size={19}/> : <Moon size={19}/>}
  </button>
}
