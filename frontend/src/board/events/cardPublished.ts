import type { EventReducer } from './eventReducer.ts'

/** Adds the card unless the snapshot already holds it, as it does when the snapshot was taken after the card was published. */
export const cardPublished: EventReducer<'cardPublished'> = (
  snapshot,
  event,
) =>
  snapshot.cards.some((card) => card.id === event.card.id)
    ? snapshot
    : { ...snapshot, cards: [...snapshot.cards, event.card] }
