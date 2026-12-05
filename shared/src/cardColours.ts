/** The pastel colours a new card can get, as CSS hex values. */
export const cardColours = [
  '#fff8c5',
  '#ffd6e0',
  '#ffe0c2',
  '#d8f5d0',
  '#cdeffa',
  '#dcd6f7',
  '#f6d6f4',
  '#d3f0e6',
] as const

/** One colour of the palette. */
export type CardColour = (typeof cardColours)[number]
