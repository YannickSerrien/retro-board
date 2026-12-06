import { useTheme } from './useTheme.ts'

/** A switch that turns dark mode on and off. */
export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === 'dark'}
      className="theme-switch"
      onClick={toggleTheme}
    >
      <span className="theme-switch-track" aria-hidden="true">
        <span className="theme-switch-knob" />
      </span>
      Dark mode
    </button>
  )
}
