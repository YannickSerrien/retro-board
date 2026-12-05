const adjectives = [
  'Bouncy',
  'Brave',
  'Calm',
  'Cheerful',
  'Clever',
  'Curious',
  'Dapper',
  'Eager',
  'Fuzzy',
  'Gentle',
  'Giddy',
  'Happy',
  'Humble',
  'Jolly',
  'Kind',
  'Lively',
  'Mellow',
  'Merry',
  'Nimble',
  'Peppy',
  'Plucky',
  'Quirky',
  'Sleepy',
  'Snappy',
  'Sparkly',
  'Sunny',
  'Swift',
  'Wise',
  'Witty',
  'Zesty',
]

const animals = [
  'Badger',
  'Beaver',
  'Capybara',
  'Dolphin',
  'Falcon',
  'Gecko',
  'Hedgehog',
  'Heron',
  'Ibex',
  'Jaguar',
  'Koala',
  'Lemur',
  'Llama',
  'Marmot',
  'Narwhal',
  'Ocelot',
  'Otter',
  'Panda',
  'Penguin',
  'Puffin',
  'Quokka',
  'Raccoon',
  'Seal',
  'Sloth',
  'Tapir',
  'Toucan',
  'Walrus',
  'Wombat',
  'Yak',
  'Zebra',
]

/**
 * Returns an "Adjective Animal" name that is not the same as any taken name, as isSameName compares them.
 * There are more pairs than participants on a board, so a free pair always exists.
 */
export function pickFunnyName(
  takenNames: string[],
  random: () => number,
): string {
  const freeNames = allFunnyNames().filter(toIsFree(takenNames))
  return pickFrom(freeNames, random)
}

/** Returns true when two display names look the same: see toComparableName for what the comparison ignores. */
export function isSameName(first: string, second: string): boolean {
  return toComparableName(first) === toComparableName(second)
}

/** Returns a check that is true for names that are not the same as any taken name, as isSameName compares them. */
function toIsFree(takenNames: string[]): (name: string) => boolean {
  const taken = new Set(takenNames.map(toComparableName))
  return (name) => !taken.has(toComparableName(name))
}

/**
 * Returns the form of a display name that uniqueness checks compare.
 * It applies NFKC normalisation, removes invisible format characters such as zero-width spaces,
 * turns each run of whitespace into one space, trims, and converts to lower case.
 */
function toComparableName(name: string): string {
  return name
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** Returns every adjective and animal pair as a name. */
function allFunnyNames(): string[] {
  return adjectives.flatMap((adjective) =>
    animals.map((animal) => `${adjective} ${animal}`),
  )
}

/** Returns one item, chosen by a random number from 0 up to, but not including, 1. */
function pickFrom<T>(items: T[], random: () => number): T {
  const item = items[Math.floor(random() * items.length)]
  if (item === undefined) throw new Error('cannot pick from an empty list')
  return item
}
