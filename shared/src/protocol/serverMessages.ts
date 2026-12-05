import type { ParticipantIdentity } from '../participant.ts'
import type { Snapshot } from '../snapshot.ts'
import type { BoardEvent } from './events.ts'

/** The rule a rejected command broke. */
export type RejectionReason =
  | 'invalidCommand'
  | 'unknownTemplate'
  | 'unknownBoard'
  | 'notJoined'
  | 'unknownColumn'
  | 'unknownActionPoint'
  | 'unknownCard'
  | 'columnNotEmpty'
  | 'notFacilitator'
  | 'notAuthor'
  | 'boardLocked'
  | 'nameTaken'
  | 'limitReached'
  | 'textTooLong'
  | 'busy'

export interface BoardCreatedMessage {
  type: 'boardCreated'
  boardId: string
  /** Sent only here, to the creator. */
  facilitatorToken: string
}

export interface SnapshotMessage {
  type: 'snapshot'
  snapshot: Snapshot
  /** Set only when the join created a participant. The client must store it to keep its name after a reload. */
  newIdentity?: ParticipantIdentity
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
