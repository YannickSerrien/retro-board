/**
 * Gives the initials of an author name for the chip on a note.
 * Two or more words give the first letter of the first two words.
 * One word gives its first two letters.
 * An empty or blank name gives an empty string.
 * Letters are taken by code point, so an emoji is not cut in half.
 */
export function getAuthorInitials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean)
  const [first, second] = words
  if (first === undefined) return ''

  const letters =
    second === undefined
      ? Array.from(first).slice(0, 2)
      : [first, second].map((word) => Array.from(word)[0])
  return letters.join('').toUpperCase()
}
