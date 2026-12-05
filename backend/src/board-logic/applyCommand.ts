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
import { addActionPoint } from './commands/addActionPoint.ts'
import { addColumn } from './commands/addColumn.ts'
import { createBoard } from './commands/createBoard.ts'
import { deleteActionPoint } from './commands/deleteActionPoint.ts'
import { deleteCard } from './commands/deleteCard.ts'
import { deleteColumn } from './commands/deleteColumn.ts'
import { editActionPoint } from './commands/editActionPoint.ts'
import { editCard } from './commands/editCard.ts'
import { editColumn } from './commands/editColumn.ts'
import { join } from './commands/join.ts'
import { ping } from './commands/ping.ts'
import { publishCard } from './commands/publishCard.ts'
import { recolourCard } from './commands/recolourCard.ts'
import { renameBoard } from './commands/renameBoard.ts'
import { renameSelf } from './commands/renameSelf.ts'
import { reorderColumns } from './commands/reorderColumns.ts'
import { lockBoard, unlockBoard } from './commands/setLock.ts'
import { resetTimer, setTimerDuration, startTimer } from './commands/timer.ts'

/** Register the handler for every new command here. */
const boardCommandHandlers: {
  [T in BoardCommandType]: BoardCommandHandler<T>
} = {
  publishCard,
  editCard,
  recolourCard,
  deleteCard,
  renameSelf,
  lockBoard,
  unlockBoard,
  addActionPoint,
  editActionPoint,
  deleteActionPoint,
  ping,
  addColumn,
  editColumn,
  reorderColumns,
  deleteColumn,
  renameBoard,
  setTimerDuration,
  startTimer,
  resetTimer,
}

/**
 * Register every new command here too, and say whether it changes cards, columns, the board title or action points.
 * A board lock rejects the commands marked true for everyone, including the facilitator.
 */
const changesBoardContent: { [T in BoardCommandType]: boolean } = {
  publishCard: true,
  editCard: true,
  recolourCard: true,
  deleteCard: true,
  renameSelf: false,
  lockBoard: false,
  unlockBoard: false,
  addActionPoint: true,
  editActionPoint: true,
  deleteActionPoint: true,
  ping: false,
  addColumn: true,
  editColumn: true,
  reorderColumns: true,
  deleteColumn: true,
  renameBoard: true,
  setTimerDuration: false,
  startTimer: false,
  resetTimer: false,
}

/**
 * Applies one command to a board for a participant at a given time.
 * A command other than createBoard and join needs the participant ID in the context, and is rejected as notJoined without it.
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
  if (command.type === 'join') {
    return withNextVersion(board, join(board, command, context))
  }
  const { participantId } = context
  if (!participantId) return reject('notJoined')
  if (board.locked && changesBoardContent[command.type]) {
    return reject('boardLocked')
  }

  return withNextVersion(
    board,
    applyBoardCommand(command.type, board, command, {
      ...context,
      participantId,
    }),
  )
}

/** Moves a changed board to the next version. A result that kept the same board object is returned as it is. */
function withNextVersion(
  board: BoardState,
  result: CommandResult,
): CommandResult {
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
