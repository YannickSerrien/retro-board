import type { EventReducer } from './eventReducer.ts'

export const cardEdited: EventReducer<'cardEdited'> = (
  snapshot,
  { cardId, text },
) => ({
  ...snapshot,
  cards: snapshot.cards.map((card) =>
    card.id === cardId ? { ...card, text } : card,
  ),
})
