import { parseTheme, type Theme } from './theme.ts'

const storageKey = 'retro-board:theme'

/** Returns the theme this browser stored, or null when the user never chose one or storage is blocked. */
export function readStoredTheme(): Theme | null {
  try {
    return parseTheme(localStorage.getItem(storageKey))
  } catch {
    return null
  }
}

/** Stores the theme so that a reload keeps it. Blocked or full storage is ignored: the choice then lasts until the page closes. */
export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(storageKey, theme)
  } catch {
    // storage is blocked or full
  }
}
