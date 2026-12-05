const emojiByShortcode = new Map(
  Object.entries({
    '+1': '👍',
    '-1': '👎',
    '100': '💯',
    alarm_clock: '⏰',
    angry: '😠',
    beer: '🍺',
    bell: '🔔',
    blue_heart: '💙',
    blush: '😊',
    boom: '💥',
    brain: '🧠',
    broken_heart: '💔',
    bug: '🐛',
    bulb: '💡',
    cake: '🍰',
    calendar: '📅',
    checkered_flag: '🏁',
    chart_with_downwards_trend: '📉',
    chart_with_upwards_trend: '📈',
    clap: '👏',
    cloud: '☁️',
    coffee: '☕',
    computer: '💻',
    confused: '😕',
    construction: '🚧',
    cookie: '🍪',
    crossed_fingers: '🤞',
    cry: '😢',
    dart: '🎯',
    disappointed: '😞',
    exclamation: '❗',
    exploding_head: '🤯',
    eyes: '👀',
    fire: '🔥',
    gear: '⚙️',
    gift: '🎁',
    green_heart: '💚',
    grimacing: '😬',
    grin: '😁',
    grinning: '😀',
    hammer: '🔨',
    handshake: '🤝',
    heart: '❤️',
    heart_eyes: '😍',
    heavy_check_mark: '✔️',
    hourglass: '⌛',
    hugs: '🤗',
    joy: '😂',
    key: '🔑',
    laughing: '😆',
    link: '🔗',
    lock: '🔒',
    mag: '🔍',
    medal: '🏅',
    mega: '📣',
    memo: '📝',
    muscle: '💪',
    nerd_face: '🤓',
    neutral_face: '😐',
    ok_hand: '👌',
    package: '📦',
    partying_face: '🥳',
    pizza: '🍕',
    point_right: '👉',
    pray: '🙏',
    purple_heart: '💜',
    pushpin: '📌',
    question: '❓',
    rage: '😡',
    rainbow: '🌈',
    raised_hand: '✋',
    raised_hands: '🙌',
    recycle: '♻️',
    relieved: '😌',
    rocket: '🚀',
    rofl: '🤣',
    roll_eyes: '🙄',
    scream: '😱',
    see_no_evil: '🙈',
    seedling: '🌱',
    shrug: '🤷',
    sleeping: '😴',
    smile: '😄',
    smiley: '😃',
    snail: '🐌',
    sob: '😭',
    sparkles: '✨',
    speech_balloon: '💬',
    star: '⭐',
    sunglasses: '😎',
    sunny: '☀️',
    sweat_smile: '😅',
    tada: '🎉',
    thinking: '🤔',
    thumbsdown: '👎',
    thumbsup: '👍',
    tired_face: '😫',
    trophy: '🏆',
    turtle: '🐢',
    unamused: '😒',
    unicorn: '🦄',
    upside_down_face: '🙃',
    warning: '⚠️',
    wave: '👋',
    white_check_mark: '✅',
    wink: '😉',
    worried: '😟',
    wrench: '🔧',
    x: '❌',
    yellow_heart: '💛',
    zap: '⚡',
  }),
)

/** The most entries that the suggestion list holds. */
export const maxSuggestions = 8

/** One emoji that a typed shortcode prefix can complete to. */
export interface EmojiSuggestion {
  shortcode: string
  emoji: string
}

/** Text with the position of the cursor in it. */
export interface TextWithCursor {
  text: string
  cursor: number
}

/** Replaces each known `:shortcode:` in the text with its emoji and leaves any other text as it is. The result is plain text for display. */
export function replaceEmojiShortcodes(text: string): string {
  return text.replace(
    /:([a-z0-9_+-]+):/g,
    (shortcode, name: string) => emojiByShortcode.get(name) ?? shortcode,
  )
}

/**
 * Returns the letters typed after an unfinished colon at the end of the text, without the colon.
 * The colon must start the text or follow white space, and a letter must follow it.
 * Returns undefined when the text ends in any other way, for example in a closed `:rocket:`.
 */
export function findShortcodePrefix(
  textBeforeCursor: string,
): string | undefined {
  return /(?:^|\s):([a-z][a-z0-9_+-]*)$/i.exec(textBeforeCursor)?.[1]
}

/**
 * Lists the emoji whose shortcode starts with the prefix, ignoring case.
 * An exact match comes first, then the others in alphabetical order, up to a fixed maximum.
 */
export function listEmojiSuggestions(prefix: string): EmojiSuggestion[] {
  const wanted = prefix.toLowerCase()
  return [...emojiByShortcode]
    .filter(([shortcode]) => shortcode.startsWith(wanted))
    .map(([shortcode, emoji]) => ({ shortcode, emoji }))
    .sort((a, b) => compareSuggestions(a, b, wanted))
    .slice(0, maxSuggestions)
}

/**
 * Replaces the unfinished shortcode before the cursor with the full shortcode and a closing colon.
 * The cursor moves to the end of the inserted shortcode.
 * Returns undefined when there is no unfinished shortcode before the cursor, or when the new text would be longer than maxLength.
 */
export function insertShortcode(
  { text, cursor }: TextWithCursor,
  shortcode: string,
  maxLength: number,
): TextWithCursor | undefined {
  const before = text.slice(0, cursor)
  const prefix = findShortcodePrefix(before)
  if (prefix === undefined) return undefined

  const start = cursor - prefix.length - 1
  const inserted = `:${shortcode}:`
  const inserting = before.slice(0, start) + inserted + text.slice(cursor)
  if (inserting.length > maxLength) return undefined
  return { text: inserting, cursor: start + inserted.length }
}

/**
 * Returns the index of the entry to highlight after an arrow key, or -1 when the list is empty.
 * From no highlight, down gives the first entry and up gives the last. Both directions wrap around.
 */
export function getNextActiveIndex(
  current: number,
  count: number,
  direction: 'up' | 'down',
): number {
  if (count === 0) return -1
  if (direction === 'down') return (current + 1) % count
  return current <= 0 ? count - 1 : current - 1
}

/** Orders an exact match of the wanted text first, and the rest alphabetically. */
function compareSuggestions(
  a: EmojiSuggestion,
  b: EmojiSuggestion,
  wanted: string,
): number {
  const exact = Number(b.shortcode === wanted) - Number(a.shortcode === wanted)
  return exact || a.shortcode.localeCompare(b.shortcode)
}
