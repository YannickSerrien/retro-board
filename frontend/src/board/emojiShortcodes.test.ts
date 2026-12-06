import { describe, expect, test } from 'vitest'
import {
  findShortcodePrefix,
  getNextActiveIndex,
  insertShortcode,
  listEmojiSuggestions,
  maxSuggestions,
  replaceEmojiShortcodes,
} from './emojiShortcodes.ts'

describe('replacing shortcodes for display', () => {
  test('a shortcode with a closing colon becomes its emoji', () => {
    expect(replaceEmojiShortcodes('Ship it :rocket: now')).toBe(
      'Ship it 🚀 now',
    )
  })

  test('an unknown shortcode stays as typed', () => {
    expect(replaceEmojiShortcodes(':nothing_like_this:')).toBe(
      ':nothing_like_this:',
    )
  })

  test('a shortcode without a closing colon stays as typed', () => {
    expect(replaceEmojiShortcodes('Ship it :rocket')).toBe('Ship it :rocket')
  })
})

describe('finding the unfinished shortcode before the cursor', () => {
  test('a colon and letters at the end of the text give the letters', () => {
    expect(findShortcodePrefix('Nice :smi')).toBe('smi')
  })

  test('a colon at the start of the text counts', () => {
    expect(findShortcodePrefix(':s')).toBe('s')
  })

  test('a lone colon gives nothing', () => {
    expect(findShortcodePrefix('Nice :')).toBeUndefined()
  })

  test('a shortcode with a closing colon gives nothing', () => {
    expect(findShortcodePrefix('Nice :smiley:')).toBeUndefined()
  })

  test('a colon after a word gives nothing', () => {
    expect(findShortcodePrefix('Note:this')).toBeUndefined()
  })

  test('a colon in a web address gives nothing', () => {
    expect(findShortcodePrefix('https://example.com')).toBeUndefined()
  })

  test('a time of day gives nothing', () => {
    expect(findShortcodePrefix('At 10:30')).toBeUndefined()
  })

  test('the closed shortcode before a new one is ignored', () => {
    expect(findShortcodePrefix(':rocket: :sm')).toBe('sm')
  })
})

describe('listing suggestions for a prefix', () => {
  test('a short prefix lists every shortcode that starts with it', () => {
    const shortcodes = listEmojiSuggestions('smi').map(
      ({ shortcode }) => shortcode,
    )

    expect(shortcodes).toEqual(['smile', 'smiley'])
  })

  test('a longer prefix narrows the list', () => {
    expect(listEmojiSuggestions('smiley')).toEqual([
      { shortcode: 'smiley', emoji: '😃' },
    ])
  })

  test('an exact match comes before longer shortcodes', () => {
    const [first] = listEmojiSuggestions('smile')

    expect(first?.shortcode).toBe('smile')
  })

  test('capital letters match like small letters', () => {
    expect(listEmojiSuggestions('SMILEY')).toEqual(
      listEmojiSuggestions('smiley'),
    )
  })

  test('a prefix that nothing starts with gives an empty list', () => {
    expect(listEmojiSuggestions('qqq')).toEqual([])
  })

  test('a one letter prefix lists a limited number of entries', () => {
    const suggestions = listEmojiSuggestions('s')

    expect(suggestions.length).toBeGreaterThan(1)
    expect(suggestions.length).toBeLessThanOrEqual(maxSuggestions)
  })
})

describe('inserting the picked shortcode', () => {
  const noLimit = 1000

  test('it replaces the prefix and adds the closing colon', () => {
    expect(
      insertShortcode({ text: 'Nice :smi', cursor: 9 }, 'smiley', noLimit),
    ).toEqual({ text: 'Nice :smiley:', cursor: 13 })
  })

  test('it keeps the text after the cursor', () => {
    expect(
      insertShortcode(
        { text: 'Nice :smi today', cursor: 9 },
        'smiley',
        noLimit,
      ),
    ).toEqual({ text: 'Nice :smiley: today', cursor: 13 })
  })

  test('text without an unfinished shortcode gives nothing', () => {
    expect(
      insertShortcode({ text: 'Nice :smiley:', cursor: 13 }, 'rocket', noLimit),
    ).toBeUndefined()
  })

  test('a result of exactly the maximum length is inserted', () => {
    expect(insertShortcode({ text: ':smi', cursor: 4 }, 'smiley', 8)).toEqual({
      text: ':smiley:',
      cursor: 8,
    })
  })

  test('a result one character over the maximum length gives nothing', () => {
    expect(
      insertShortcode({ text: ':smi', cursor: 4 }, 'smiley', 7),
    ).toBeUndefined()
  })
})

describe('moving the highlight with the arrow keys', () => {
  test('down from no highlight gives the first entry', () => {
    expect(getNextActiveIndex(-1, 3, 'down')).toBe(0)
  })

  test('down from the last entry wraps to the first', () => {
    expect(getNextActiveIndex(2, 3, 'down')).toBe(0)
  })

  test('up from no highlight gives the last entry', () => {
    expect(getNextActiveIndex(-1, 3, 'up')).toBe(2)
  })

  test('up from the first entry wraps to the last', () => {
    expect(getNextActiveIndex(0, 3, 'up')).toBe(2)
  })

  test('up from a later entry gives the one before it', () => {
    expect(getNextActiveIndex(2, 3, 'up')).toBe(1)
  })

  test('an empty list gives no highlight', () => {
    expect(getNextActiveIndex(-1, 0, 'down')).toBe(-1)
  })
})
