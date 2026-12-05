/** The author changed the colour of a card. */
export interface CardRecolouredEvent {
  type: 'cardRecoloured'
  cardId: string
  /** One of the card colours, as a CSS hex value. */
  colour: string
}
