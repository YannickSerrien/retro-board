import type { CardPublishedEvent } from './events/cardPublished.ts'

/** A change to a board that the server broadcasts to every connection on it. Register every new event here. */
export type BoardEvent = CardPublishedEvent

export type BoardEventType = BoardEvent['type']

type BoardEventMap = { [E in BoardEvent as E['type']]: E }

/** The event with the given type. Written as a map lookup so that registries keyed by event type type-check. */
export type BoardEventOfType<T extends BoardEventType> = BoardEventMap[T]
