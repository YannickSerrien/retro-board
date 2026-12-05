import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'

/** Removes an action point. */
export const deleteActionPoint: BoardCommandHandler<'deleteActionPoint'> = (
  board,
  { actionPointId },
) => {
  if (!board.actionPoints.some(({ id }) => id === actionPointId)) {
    return reject('unknownActionPoint')
  }

  const actionPoints = board.actionPoints.filter(
    ({ id }) => id !== actionPointId,
  )
  return accept({ ...board, actionPoints }, [
    { type: 'actionPointDeleted', actionPointId },
  ])
}
