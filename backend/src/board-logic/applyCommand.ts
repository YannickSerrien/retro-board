import type { Command, CommandOfType } from '@retro-board/shared'
import type { BoardState } from './boardState.ts'
import {
  reject,
  type BoardCommandHandler,
  type ApplyCommandContext,
  type BoardCommandContext,
  type BoardCommandType,
  type CommandResult,
} from './commandResult.ts'
import { createBoard } from './commands/createBoard.ts'
import { join } from './commands/join.ts'
import { publishCard } from './commands/publishCard.ts'

/** Register the handler for every new command here. */
const boardCommandHandlers: {
  [T in BoardCommandType]: BoardCommandHandler<T>
} = {
  join,
  publishCard,
}

/**
 * Applies one command to a board for a participant at a given time.
 * A command other than createBoard needs the participant ID in the context, and is rejected as notJoined without it.
 * Pass undefined as the board for a createBoard command, or when the board does not exist.
 * An accepted command that changes the board has the next version and the events to broadcast.
 */
export function applyCommand(
  board: BoardState | undefined,
  command: Command,
  context: ApplyCommandContext,
): CommandResult {
  if (command.type === 'createBoard') return createBoard(command, context)
  if (!board) return reject('unknownBoard')
  const { participantId } = context
  if (!participantId) return reject('notJoined')

  const result = applyBoardCommand(command.type, board, command, {
    ...context,
    participantId,
  })
  return result.accepted && result.board !== board
    ? { ...result, board: { ...result.board, version: board.version + 1 } }
    : result
}

function applyBoardCommand<T extends BoardCommandType>(
  type: T,
  board: BoardState,
  command: CommandOfType<T>,
  context: BoardCommandContext,
): CommandResult {
  const handler: BoardCommandHandler<T> = boardCommandHandlers[type]
  return handler(board, command, context)
}
