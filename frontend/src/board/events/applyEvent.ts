import type {
  BoardEventOfType,
  BoardEventType,
  EventMessage,
  Snapshot,
} from '@retro-board/shared'
import { cardPublished } from './cardPublished.ts'
import type { EventReducer } from './eventReducer.ts'

/** Register the reducer for every new event here. */
const eventReducers: { [T in BoardEventType]: EventReducer<T> } = {
  cardPublished,
}

/** Applies an event message to a snapshot and moves it to the message's board version. */
export function applyEvent(
  snapshot: Snapshot,
  message: EventMessage,
): Snapshot {
  const next = reduce(message.event.type, snapshot, message.event)
  return { ...next, version: message.version }
}

function reduce<T extends BoardEventType>(
  type: T,
  snapshot: Snapshot,
  event: BoardEventOfType<T>,
): Snapshot {
  const reducer: EventReducer<T> = eventReducers[type]
  return reducer(snapshot, event)
}
