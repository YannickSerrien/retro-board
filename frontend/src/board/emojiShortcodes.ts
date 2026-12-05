const emojiByShortcode = new Map(
  Object.entries({
    '+1': '👍',
    '-1': '👎',
    bug: '🐛',
    bulb: '💡',
    clap: '👏',
    coffee: '☕',
    construction: '🚧',
    eyes: '👀',
    fire: '🔥',
    heart: '❤️',
    hourglass: '⌛',
    joy: '😂',
    muscle: '💪',
    warning: '⚠️',
    pray: '🙏',
    raised_hands: '🙌',
    rocket: '🚀',
    smile: '😄',
    sob: '😭',
    sparkles: '✨',
    tada: '🎉',
    thinking: '🤔',
    thumbsdown: '👎',
    thumbsup: '👍',
    trophy: '🏆',
    white_check_mark: '✅',
    x: '❌',
  }),
)

/** Replaces each known `:shortcode:` in the text with its emoji and leaves any other text as it is. The result is plain text for display. */
export function replaceEmojiShortcodes(text: string): string {
  return text.replace(
    /:([a-z0-9_+-]+):/g,
    (shortcode, name: string) => emojiByShortcode.get(name) ?? shortcode,
  )
}
