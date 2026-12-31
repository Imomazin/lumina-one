import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../modules/risk/contexts/ThemeContext'
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const light = resolvedTheme === 'light'
  return <div className="appearance-switch" role="group" aria-label="Appearance">
    <button type="button" aria-pressed={light} title="White theme" aria-label="White theme" onClick={() => setTheme('light')}><Sun size={15}/><span>White</span></button>
    <button type="button" aria-pressed={!light} title="Black theme" aria-label="Black theme" onClick={() => setTheme('black')}><Moon size={15}/><span>Black</span></button>
  </div>
}
export function OpticImage({className, alt='', priority=false}: {className?: string; alt?: string; priority?: boolean}) {
  const {resolvedTheme} = useTheme()
  return <img className={className} src={resolvedTheme === 'light' ? '/images/lumina-optic-light.webp' : '/images/lumina-optic.webp'} alt={alt} fetchPriority={priority ? 'high' : 'auto'}/>
}
