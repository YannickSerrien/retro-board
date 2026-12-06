import { useEffect, useState, useSyncExternalStore } from 'react'
import { getOppositeTheme, resolveTheme, type Theme } from './theme.ts'
import { readStoredTheme, saveTheme } from './themeStorage.ts'

const darkSystemQuery = '(prefers-color-scheme: dark)'

function subscribeToSystemTheme(onChange: () => void): () => void {
  const query = matchMedia(darkSystemQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function getSystemPrefersDark(): boolean {
  return matchMedia(darkSystemQuery).matches
}

/**
 * Returns the theme to show and a function that switches to the other theme.
 * Until the user switches, the theme follows the system setting.
 * A switch is stored in the browser.
 * The theme is set as the `data-theme` attribute of the page root, where the stylesheets read it.
 */
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const [stored, setStored] = useState(readStoredTheme)
  const systemPrefersDark = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemPrefersDark,
  )
  const theme = resolveTheme(stored, systemPrefersDark)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    const next = getOppositeTheme(theme)
    saveTheme(next)
    setStored(next)
  }

  return { theme, toggleTheme }
}
