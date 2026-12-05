import { limits } from '@retro-board/shared'
import { buildActionPoint } from '../actionPoint.ts'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'

/** Appends an action point. Rejects it when the board holds the maximum number of action points. */
export const addActionPoint: BoardCommandHandler<'addActionPoint'> = (
  board,
  command,
  { newId },
) => {
  if (board.actionPoints.length >= limits.actionPointsPerBoard) {
    return reject('limitReached')
  }

  const actionPoint = buildActionPoint(newId(), command)
  return accept(
    { ...board, actionPoints: [...board.actionPoints, actionPoint] },
    [{ type: 'actionPointAdded', actionPoint }],
  )
}
