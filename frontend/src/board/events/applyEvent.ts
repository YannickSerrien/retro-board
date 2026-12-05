import type {
  BoardEventOfType,
  BoardEventType,
  EventMessage,
  Snapshot,
} from '@retro-board/shared'
import { actionPointAdded } from './actionPointAdded.ts'
import { actionPointDeleted } from './actionPointDeleted.ts'
import { actionPointEdited } from './actionPointEdited.ts'
import { boardRenamed } from './boardRenamed.ts'
import { cardDeleted } from './cardDeleted.ts'
import { cardEdited } from './cardEdited.ts'
import { cardPublished } from './cardPublished.ts'
import { cardRecoloured } from './cardRecoloured.ts'
import { columnAdded } from './columnAdded.ts'
import { columnDeleted } from './columnDeleted.ts'
import { columnEdited } from './columnEdited.ts'
import { columnsReordered } from './columnsReordered.ts'
import { lockChanged } from './lockChanged.ts'
import { participantJoined } from './participantJoined.ts'
import { participantLeft } from './participantLeft.ts'
import { participantRenamed } from './participantRenamed.ts'
import { timerChanged } from './timerChanged.ts'
import type { EventReducer } from './eventReducer.ts'

/** Register the reducer for every new event here. */
const eventReducers: { [T in BoardEventType]: EventReducer<T> } = {
  boardRenamed,
  cardPublished,
  cardEdited,
  cardRecoloured,
  cardDeleted,
  columnAdded,
  columnDeleted,
  columnEdited,
  columnsReordered,
  lockChanged,
  participantJoined,
  participantLeft,
  participantRenamed,
  actionPointAdded,
  actionPointEdited,
  actionPointDeleted,
  timerChanged,
}

/** Applies an event message to a snapshot and moves it to the message's board version. */
export function applyEvent(
  snapshot: Snapshot,
  message: EventMessage,
): Snapshot {
  const next = reduce(message.event.type, snapshot, message.event)
  return { ...next, version: Math.max(snapshot.version, message.version) }
}

function reduce<T extends BoardEventType>(
  type: T,
  snapshot: Snapshot,
  event: BoardEventOfType<T>,
): Snapshot {
  const reducer: EventReducer<T> = eventReducers[type]
  return reducer(snapshot, event)
}
