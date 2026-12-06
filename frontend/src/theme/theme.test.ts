import { describe, expect, test } from 'vitest'
import { getOppositeTheme, parseTheme, resolveTheme } from './theme.ts'

describe('parsing a stored theme', () => {
  test('light and dark are returned', () => {
    expect(parseTheme('light')).toBe('light')
    expect(parseTheme('dark')).toBe('dark')
  })

  test('a missing value gives null', () => {
    expect(parseTheme(null)).toBeNull()
  })

  test('an unknown value gives null', () => {
    expect(parseTheme('sepia')).toBeNull()
  })
})

describe('resolving the theme to show', () => {
  test('a stored light theme wins over a dark system', () => {
    expect(resolveTheme('light', true)).toBe('light')
  })

  test('a stored dark theme wins over a light system', () => {
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  test('without a stored theme a dark system gives dark', () => {
    expect(resolveTheme(null, true)).toBe('dark')
  })

  test('without a stored theme a light system gives light', () => {
    expect(resolveTheme(null, false)).toBe('light')
  })
})

describe('getting the opposite theme', () => {
  test('light gives dark', () => {
    expect(getOppositeTheme('light')).toBe('dark')
  })

  test('dark gives light', () => {
    expect(getOppositeTheme('dark')).toBe('light')
  })
})
