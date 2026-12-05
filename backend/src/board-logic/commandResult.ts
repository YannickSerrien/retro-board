import type {
  BoardEvent,
  CommandOfType,
  CommandType,
  ParticipantIdentity,
  RejectionReason,
} from '@retro-board/shared'
import type { BoardState } from './boardState.ts'

/** What the board logic needs besides the command: the time, and sources of new IDs and random numbers so that results are reproducible. */
export interface CommandContext {
  now: number
  newId: () => string
  /** Returns a number from 0 up to, but not including, 1. */
  random: () => number
}

/** Context for a command sent by a known participant. */
export interface BoardCommandContext extends CommandContext {
  participantId: string
}

/** Context for applyCommand. A createBoard command has no participant yet. */
export interface ApplyCommandContext extends CommandContext {
  participantId: string | undefined
}

/** The participant an accepted join command resolved to. The new identity is set only when the join created the participant. */
export interface JoinedParticipant {
  participantId: string
  newIdentity?: ParticipantIdentity
}

export type CommandResult =
  | {
      accepted: true
      board: BoardState
      events: BoardEvent[]
      /** Set by an accepted join command and by no other command. */
      joined?: JoinedParticipant
      /** Set by an accepted createBoard command and by no other command. Only the creator may receive it. */
      facilitatorToken?: string
    }
  | { accepted: false; reason: RejectionReason }

/** Every command type that applies to an existing board for a participant who has already joined. */
export type BoardCommandType = Exclude<CommandType, 'createBoard' | 'join'>

/** Applies one command type to an existing board. Return the given board object when nothing changed, and a new object when something did. */
export type BoardCommandHandler<T extends BoardCommandType> = (
  board: BoardState,
  command: CommandOfType<T>,
  context: BoardCommandContext,
) => CommandResult

export function accept(board: BoardState, events: BoardEvent[]): CommandResult {
  return { accepted: true, board, events }
}

/** Accepts a join, with the board that now holds the participant and the participant it resolved to. */
export function acceptJoin(
  board: BoardState,
  joined: JoinedParticipant,
): CommandResult {
  return { accepted: true, board, events: [], joined }
}

/** Accepts a createBoard, with the facilitator token that only the creator receives. */
export function acceptCreated(
  board: BoardState,
  facilitatorToken: string,
): CommandResult {
  return { accepted: true, board, events: [], facilitatorToken }
}

export function reject(reason: RejectionReason): CommandResult {
  return { accepted: false, reason }
}
