import type { CardColour } from '../../cardColours.ts'

/** The author changed the colour of a card. */
export interface CardRecolouredEvent {
  type: 'cardRecoloured'
  cardId: string
  colour: CardColour
}
