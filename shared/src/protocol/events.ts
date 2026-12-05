import type { ActionPointAddedEvent } from './events/actionPointAdded.ts'
import type { ActionPointDeletedEvent } from './events/actionPointDeleted.ts'
import type { ActionPointEditedEvent } from './events/actionPointEdited.ts'
import type { BoardRenamedEvent } from './events/boardRenamed.ts'
import type { CardDeletedEvent } from './events/cardDeleted.ts'
import type { CardEditedEvent } from './events/cardEdited.ts'
import type { CardPublishedEvent } from './events/cardPublished.ts'
import type { CardRecolouredEvent } from './events/cardRecoloured.ts'
import type { ColumnAddedEvent } from './events/columnAdded.ts'
import type { ColumnDeletedEvent } from './events/columnDeleted.ts'
import type { ColumnEditedEvent } from './events/columnEdited.ts'
import type { ColumnsReorderedEvent } from './events/columnsReordered.ts'
import type { LockChangedEvent } from './events/lockChanged.ts'
import type { OfType } from './ofType.ts'
import type { ParticipantJoinedEvent } from './events/participantJoined.ts'
import type { ParticipantLeftEvent } from './events/participantLeft.ts'
import type { ParticipantRenamedEvent } from './events/participantRenamed.ts'
import type { TimerChangedEvent } from './events/timerChanged.ts'

/** A change to a board that the server broadcasts to every connection on it. Register every new event here. */
export type BoardEvent =
  | BoardRenamedEvent
  | CardPublishedEvent
  | CardEditedEvent
  | CardRecolouredEvent
  | CardDeletedEvent
  | ColumnAddedEvent
  | ColumnDeletedEvent
  | ColumnEditedEvent
  | ColumnsReorderedEvent
  | LockChangedEvent
  | ParticipantJoinedEvent
  | ParticipantLeftEvent
  | ParticipantRenamedEvent
  | ActionPointAddedEvent
  | ActionPointEditedEvent
  | ActionPointDeletedEvent
  | TimerChangedEvent

export type BoardEventType = BoardEvent['type']

/** The event with the given type. */
export type BoardEventOfType<T extends BoardEventType> = OfType<BoardEvent, T>
