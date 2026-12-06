/** The colour theme of the app. */
export type Theme = 'light' | 'dark'

/** Returns the theme in a stored value, or null when the value is missing or not a theme. */
export function parseTheme(value: string | null): Theme | null {
  return value === 'light' || value === 'dark' ? value : null
}

/** Returns the theme to show: the stored choice when there is one, otherwise the system setting. */
export function resolveTheme(
  stored: Theme | null,
  systemPrefersDark: boolean,
): Theme {
  if (stored) return stored
  return systemPrefersDark ? 'dark' : 'light'
}

/** Returns the theme that the switch changes to. */
export function getOppositeTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark'
}
