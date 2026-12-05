import { isFacilitator } from '../facilitator.ts'
import type { BoardState } from '../boardState.ts'
import {
  accept,
  reject,
  type BoardCommandContext,
  type BoardCommandHandler,
  type CommandResult,
} from '../commandResult.ts'

/** Locks the board. Only a facilitator may do this. */
export const lockBoard: BoardCommandHandler<'lockBoard'> = (
  board,
  _command,
  context,
) => setLocked(board, context, true)

/** Unlocks the board. Only a facilitator may do this. */
export const unlockBoard: BoardCommandHandler<'unlockBoard'> = (
  board,
  _command,
  context,
) => setLocked(board, context, false)

/** Sets the lock for a facilitator. Setting the lock to its current value changes nothing. */
function setLocked(
  board: BoardState,
  { participantId }: BoardCommandContext,
  locked: boolean,
): CommandResult {
  if (!isFacilitator(board, participantId)) return reject('notFacilitator')
  if (board.locked === locked) return accept(board, [])

  return accept({ ...board, locked }, [{ type: 'lockChanged', locked }])
}
