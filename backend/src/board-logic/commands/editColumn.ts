import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'
import { facilitatorOnly } from '../facilitator.ts'

/** Replaces the title and the description of a column. A change that sets the values the column already has changes nothing. */
export const editColumn: BoardCommandHandler<'editColumn'> = facilitatorOnly(
  (board, { columnId, title, description }) => {
    const current = board.columns.find((column) => column.id === columnId)
    if (!current) return reject('unknownColumn')
    if (current.title === title && current.description === description) {
      return accept(board, [])
    }

    const column = { ...current, title, description }
    return accept(
      {
        ...board,
        columns: board.columns.map((existing) =>
          existing === current ? column : existing,
        ),
      },
      [{ type: 'columnEdited', column }],
    )
  },
)
