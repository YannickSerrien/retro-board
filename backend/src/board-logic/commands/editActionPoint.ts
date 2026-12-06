import { buildActionPoint } from '../actionPoint.ts'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'

/** Replaces the description and owner of an action point. The action point keeps its position. */
export const editActionPoint: BoardCommandHandler<'editActionPoint'> = (
  board,
  command,
) => {
  const { actionPointId } = command
  if (!board.actionPoints.some(({ id }) => id === actionPointId)) {
    return reject('unknownActionPoint')
  }

  const actionPoint = buildActionPoint(actionPointId, command)
  const actionPoints = board.actionPoints.map((existing) =>
    existing.id === actionPointId ? actionPoint : existing,
  )
  return accept({ ...board, actionPoints }, [
    { type: 'actionPointEdited', actionPoint },
  ])
}
