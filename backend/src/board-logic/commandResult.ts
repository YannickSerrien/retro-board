import type {
  BoardEvent,
  CommandOfType,
  CommandType,
  RejectionReason,
} from '@retro-board/shared'
import type { BoardState } from './boardState.ts'

/** Who sends the command, and when the server received it. */
export interface CommandContext {
  participantId: string
  now: number
}

export type CommandResult =
  | { accepted: true; board: BoardState; events: BoardEvent[] }
  | { accepted: false; reason: RejectionReason }

/** Every command type that applies to an existing board. */
export type BoardCommandType = Exclude<CommandType, 'createBoard'>

/** Applies one command type to an existing board. Return the given board object when nothing changed, and a new object when something did. */
export type BoardCommandHandler<T extends BoardCommandType> = (
  board: BoardState,
  command: CommandOfType<T>,
  context: CommandContext,
) => CommandResult

export function accept(board: BoardState, events: BoardEvent[]): CommandResult {
  return { accepted: true, board, events }
}

export function reject(reason: RejectionReason): CommandResult {
  return { accepted: false, reason }
}
