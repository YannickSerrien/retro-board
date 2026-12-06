import { describe, expect, test } from 'vitest'
import { getTextToSave } from './editedText.ts'

describe('getting the text to save after an edit', () => {
  test('a changed text is returned trimmed', () => {
    expect(getTextToSave('Good', '  Great ', { required: true })).toBe('Great')
  })

  test('an unchanged text gives null', () => {
    expect(getTextToSave('Good', ' Good ', { required: true })).toBeNull()
  })

  test('an empty required text gives null, so the old text stays', () => {
    expect(getTextToSave('Good', '   ', { required: true })).toBeNull()
  })

  test('an empty optional text clears the old text', () => {
    expect(getTextToSave('Why', '  ', { required: false })).toBe('')
  })

  test('an empty optional text over an empty one gives null', () => {
    expect(getTextToSave('', '', { required: false })).toBeNull()
  })
})
