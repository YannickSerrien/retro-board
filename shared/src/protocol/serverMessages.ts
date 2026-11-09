import type { Snapshot } from '../snapshot.ts'
import type { BoardEvent } from './events.ts'

/** The rule a rejected command broke. */
export type RejectionReason =
  | 'invalidCommand'
  | 'unknownTemplate'
  | 'unknownBoard'
  | 'notJoined'
  | 'unknownColumn'
  | 'busy'

export interface BoardCreatedMessage {
  type: 'boardCreated'
  boardId: string
}

export interface SnapshotMessage {
  type: 'snapshot'
  snapshot: Snapshot
}

/** Sent only to the client whose command was rejected. */
export interface RejectedMessage {
  type: 'rejected'
  reason: RejectionReason
}

/** Wraps a board event with the board version after the change. */
export interface EventMessage {
  type: 'event'
  version: number
  event: BoardEvent
}

export type ServerMessage =
  BoardCreatedMessage | SnapshotMessage | RejectedMessage | EventMessage
