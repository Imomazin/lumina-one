import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../modules/risk/contexts/ThemeContext'
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const light = resolvedTheme === 'light'
  return <div className="appearance-switch" role="group" aria-label="Appearance">
    <button type="button" aria-pressed={light} title="Light mode" aria-label="Light mode" onClick={() => setTheme('light')}><Sun size={15}/><span>Light</span></button>
    <button type="button" aria-pressed={!light} title="Dark mode" aria-label="Dark mode" onClick={() => setTheme('black')}><Moon size={15}/><span>Dark</span></button>
  </div>
}
export function OpticImage({className, alt='', priority=false}: {className?: string; alt?: string; priority?: boolean}) {
  const {resolvedTheme} = useTheme()
  return <img className={className} src={resolvedTheme === 'light' ? '/images/lumina-optic-light.webp' : '/images/lumina-optic.webp'} alt={alt} fetchPriority={priority ? 'high' : 'auto'}/>
}
