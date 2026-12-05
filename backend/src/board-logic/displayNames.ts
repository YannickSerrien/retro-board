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

/** Returns an "Adjective Animal" name that differs from every taken name, ignoring case. A board that has used every pair gets a number after the name. */
export function pickFunnyName(
  takenNames: string[],
  random: () => number,
): string {
  const isFree = toIsFree(takenNames)
  const freeNames = allFunnyNames().filter(isFree)
  if (freeNames.length > 0) return pickFrom(freeNames, random)
  return pickNumberedName(pickFrom(allFunnyNames(), random), isFree)
}

/** Returns true when two display names are the same, ignoring case. */
export function isSameName(first: string, second: string): boolean {
  return first.toLowerCase() === second.toLowerCase()
}

/** Returns a check that is true for names that no taken name equals, ignoring case. */
function toIsFree(takenNames: string[]): (name: string) => boolean {
  const taken = new Set(takenNames.map((name) => name.toLowerCase()))
  return (name) => !taken.has(name.toLowerCase())
}

/** Returns every adjective and animal pair as a name. */
function allFunnyNames(): string[] {
  return adjectives.flatMap((adjective) =>
    animals.map((animal) => `${adjective} ${animal}`),
  )
}

/** Returns the base name followed by the lowest number, from 2, that makes it free. */
function pickNumberedName(
  base: string,
  isFree: (name: string) => boolean,
): string {
  for (let number = 2; ; number++) {
    const name = `${base} ${number}`
    if (isFree(name)) return name
  }
}

/** Returns one item, chosen by a random number from 0 up to, but not including, 1. */
function pickFrom<T>(items: T[], random: () => number): T {
  const item = items[Math.floor(random() * items.length)]
  if (item === undefined) throw new Error('cannot pick from an empty list')
  return item
}
