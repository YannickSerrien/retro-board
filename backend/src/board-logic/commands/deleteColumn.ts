import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'
import { facilitatorOnly } from '../facilitator.ts'

/** Deletes a column. Rejects the command as columnNotEmpty while the column holds a card. */
export const deleteColumn: BoardCommandHandler<'deleteColumn'> =
  facilitatorOnly((board, { columnId }) => {
    if (!board.columns.some((column) => column.id === columnId)) {
      return reject('unknownColumn')
    }
    if (board.cards.some((card) => card.columnId === columnId)) {
      return reject('columnNotEmpty')
    }

    return accept(
      {
        ...board,
        columns: board.columns.filter((column) => column.id !== columnId),
      },
      [{ type: 'columnDeleted', columnId }],
    )
  })
