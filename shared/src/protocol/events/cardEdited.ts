/** The author changed the text of a card. */
export interface CardEditedEvent {
  type: 'cardEdited'
  cardId: string
  text: string
}
