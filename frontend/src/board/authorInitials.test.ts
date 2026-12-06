import { describe, expect, test } from 'vitest'
import { getAuthorInitials } from './authorInitials.ts'

describe('getting the initials of an author name', () => {
  test('two words give the first letter of each in upper case', () => {
    expect(getAuthorInitials('ada lovelace')).toBe('AL')
  })

  test('more than two words use only the first two', () => {
    expect(getAuthorInitials('Mary Jane Watson')).toBe('MJ')
  })

  test('one word gives its first two letters', () => {
    expect(getAuthorInitials('Yannick')).toBe('YA')
  })

  test('extra spaces around and between words are ignored', () => {
    expect(getAuthorInitials('  Ada   Lovelace  ')).toBe('AL')
  })

  test('an emoji first is kept whole', () => {
    expect(getAuthorInitials('😀 Sam')).toBe('😀S')
  })

  test('one word that starts with an emoji keeps the emoji whole', () => {
    expect(getAuthorInitials('😀Sam')).toBe('😀S')
  })

  test('an accented letter is made upper case', () => {
    expect(getAuthorInitials('élodie')).toBe('ÉL')
  })

  test('an empty name gives an empty string', () => {
    expect(getAuthorInitials('')).toBe('')
  })

  test('a blank name gives an empty string', () => {
    expect(getAuthorInitials('   ')).toBe('')
  })

  test('a one letter name gives that letter', () => {
    expect(getAuthorInitials('x')).toBe('X')
  })
})
