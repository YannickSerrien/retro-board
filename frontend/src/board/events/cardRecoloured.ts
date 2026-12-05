import type { EventReducer } from './eventReducer.ts'

export const cardRecoloured: EventReducer<'cardRecoloured'> = (
  snapshot,
  { cardId, colour },
) => ({
  ...snapshot,
  cards: snapshot.cards.map((card) =>
    card.id === cardId ? { ...card, colour } : card,
  ),
})
