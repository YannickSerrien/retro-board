import type { CardPublishedEvent } from './events/cardPublished.ts'
import type { LockChangedEvent } from './events/lockChanged.ts'
import type { OfType } from './ofType.ts'
import type { ParticipantJoinedEvent } from './events/participantJoined.ts'
import type { ParticipantLeftEvent } from './events/participantLeft.ts'
import type { ParticipantRenamedEvent } from './events/participantRenamed.ts'
import type { TimerChangedEvent } from './events/timerChanged.ts'

/** A change to a board that the server broadcasts to every connection on it. Register every new event here. */
export type BoardEvent =
  | CardPublishedEvent
  | LockChangedEvent
  | ParticipantJoinedEvent
  | ParticipantLeftEvent
  | ParticipantRenamedEvent
  | TimerChangedEvent

export type BoardEventType = BoardEvent['type']

/** The event with the given type. */
export type BoardEventOfType<T extends BoardEventType> = OfType<BoardEvent, T>
