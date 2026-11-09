import type { EventReducer } from './eventReducer.ts'

export const cardPublished: EventReducer<'cardPublished'> = (
  snapshot,
  event,
) => ({ ...snapshot, cards: [...snapshot.cards, event.card] })
