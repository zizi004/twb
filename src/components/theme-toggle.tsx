import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'

const storageKey = 'twb-sound.theme'
type Theme = 'dark' | 'light'

function readTheme(): Theme {
  try {
    return localStorage.getItem(storageKey) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#100E0C' : '#F3EEE6')
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readTheme)

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    applyTheme(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      /* The theme still changes for this visit. */
    }
  }

  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className="inline-flex size-11 items-center justify-center rounded-full border border-line text-ink"
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={dark}
      onClick={toggle}
    >
      {dark ? <Sun aria-hidden="true" className="size-4" /> : <Moon aria-hidden="true" className="size-4" />}
    </button>
  )
}
