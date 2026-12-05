import { limits, type Column } from '@retro-board/shared'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'
import { facilitatorOnly } from '../facilitator.ts'

/** Adds a column after the last one. Rejects the command when the board already holds the maximum number of columns. */
export const addColumn: BoardCommandHandler<'addColumn'> = facilitatorOnly(
  (board, { title, description }, { newId }) => {
    if (board.columns.length >= limits.columnsPerBoard) {
      return reject('limitReached')
    }

    const column: Column = { id: newId(), title, description }
    return accept({ ...board, columns: [...board.columns, column] }, [
      { type: 'columnAdded', column },
    ])
  },
)
