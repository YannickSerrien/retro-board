import type { CardPublishedEvent } from './events/cardPublished.ts'
import type { OfType } from './ofType.ts'

/** A change to a board that the server broadcasts to every connection on it. Register every new event here. */
export type BoardEvent = CardPublishedEvent

export type BoardEventType = BoardEvent['type']

/** The event with the given type. */
export type BoardEventOfType<T extends BoardEventType> = OfType<BoardEvent, T>
