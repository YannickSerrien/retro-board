import { cardColours, type CardColour } from '@retro-board/shared'

/**
 * Returns the colour that a participant's new cards start with, chosen from the stored hash of the participant secret.
 * The same hash always gives the same colour, and nothing is stored for it.
 * The hash never reaches a client, so a client cannot work out whose colour is which. Two participants can end up with the same colour.
 */
export function pickColourFromSecretHash(secretHash: string): CardColour {
  const hashStart = Buffer.from(secretHash, 'base64url').readUInt32BE(0)
  const colour = cardColours[hashStart % cardColours.length]
  if (colour === undefined) throw new Error('the card palette is empty')
  return colour
}
