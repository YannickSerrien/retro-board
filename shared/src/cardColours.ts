/** The pastel colours a card can have. */
export const cardColours = [
  '#ffd6e0',
  '#ffe5b4',
  '#fff5ba',
  '#d4f4dd',
  '#c9efe9',
  '#cfe4ff',
  '#e3d7ff',
  '#f5d5f2',
] as const

export type CardColour = (typeof cardColours)[number]
