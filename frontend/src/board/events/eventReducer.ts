import type {
  BoardEventOfType,
  BoardEventType,
  Snapshot,
} from '@retro-board/shared'

/** Applies one event type to the snapshot a client holds. */
export type EventReducer<T extends BoardEventType> = (
  snapshot: Snapshot,
  event: BoardEventOfType<T>,
) => Snapshot
