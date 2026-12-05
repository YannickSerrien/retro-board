import type {
  BoardEvent,
  CommandOfType,
  CommandType,
  RejectionReason,
} from '@retro-board/shared'
import type { BoardState } from './boardState.ts'

/** What the board logic needs besides the command: the time, and a source of new IDs so that results are reproducible. */
export interface CommandContext {
  now: number
  newId: () => string
}

/** Context for a command sent by a known participant. */
export interface BoardCommandContext extends CommandContext {
  participantId: string
}

/** Context for applyCommand. A createBoard command has no participant yet. */
export interface ApplyCommandContext extends CommandContext {
  participantId: string | undefined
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
  context: BoardCommandContext,
) => CommandResult

export function accept(board: BoardState, events: BoardEvent[]): CommandResult {
  return { accepted: true, board, events }
}

export function reject(reason: RejectionReason): CommandResult {
  return { accepted: false, reason }
}
