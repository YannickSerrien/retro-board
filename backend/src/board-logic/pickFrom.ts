/** Returns one item, chosen by a random number from 0 up to, but not including, 1. Throws on an empty list. */
export function pickFrom<T>(items: readonly T[], random: () => number): T {
  const item = items[Math.floor(random() * items.length)]
  if (item === undefined) throw new Error('cannot pick from an empty list')
  return item
}
