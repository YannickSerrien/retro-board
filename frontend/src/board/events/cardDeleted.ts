import type { EventReducer } from './eventReducer.ts'

export const cardDeleted: EventReducer<'cardDeleted'> = (
  snapshot,
  { cardId },
) => ({
  ...snapshot,
  cards: snapshot.cards.filter(({ id }) => id !== cardId),
})
