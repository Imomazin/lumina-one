import type { ReactNode } from 'react';
import { createContext, useContext, useState, useEffect } from 'react';

type Theme = 'light' | 'dark' | 'black' | 'system';

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: 'light' | 'dark' | 'black';
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    let stored: string | null = null; try { stored = localStorage.getItem('theme') || localStorage.getItem('lumina_r_theme'); } catch { /* storage unavailable */ }
    return stored === 'light' || stored === 'dark' || stored === 'black' || stored === 'system' ? stored : 'light';  // White mode is the default for new visitors
  });

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark' | 'black'>(() => theme === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme);

  useEffect(() => {
    const root = window.document.documentElement;

    const updateTheme = () => {
      let effectiveTheme: 'light' | 'dark' | 'black';

      if (theme === 'system') {
        effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      } else {
        effectiveTheme = theme;
      }

      setResolvedTheme(effectiveTheme);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',effectiveTheme==='light'?'#ffffff':'#080807');

      // Remove all theme classes first
      root.classList.remove('dark', 'black');
      root.dataset.theme = effectiveTheme === 'light' ? 'white' : 'black';

      if (effectiveTheme === 'dark') {
        root.classList.add('dark');
      } else if (effectiveTheme === 'black') {
        root.classList.add('dark', 'black');
      }
    };

    updateTheme();

    // Listen for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        updateTheme();
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    try { localStorage.setItem('theme', newTheme); } catch { /* preference remains active for this session */ }
  };

  const toggleTheme = () => {
    const themes: Theme[] = ['black', 'dark', 'light'];  // Black/Dark first, Light as alternative
    const currentIndex = themes.indexOf(resolvedTheme);
    const nextIndex = (currentIndex + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
