import type { Column } from '@retro-board/shared'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'
import { facilitatorOnly } from '../facilitator.ts'

/**
 * Sets the column order. The IDs must be those of the columns on the board, each once.
 * Any other list is rejected as invalidCommand, for example one built from a board that has since gained a column.
 */
export const reorderColumns: BoardCommandHandler<'reorderColumns'> =
  facilitatorOnly((board, { columnIds }) => {
    const columns = pickColumnsInOrder(board.columns, columnIds)
    if (!columns) return reject('invalidCommand')
    if (columns.every((column, index) => column === board.columns[index])) {
      return accept(board, [])
    }

    return accept({ ...board, columns }, [
      { type: 'columnsReordered', columnIds },
    ])
  })

/** Returns the columns in the order of the IDs, or undefined when the IDs are not exactly the IDs of the columns. */
function pickColumnsInOrder(
  columns: Column[],
  columnIds: string[],
): Column[] | undefined {
  const ordered = columnIds.flatMap((columnId) => {
    const column = columns.find(({ id }) => id === columnId)
    return column ? [column] : []
  })
  const isPermutation =
    ordered.length === columns.length &&
    new Set(ordered).size === columns.length
  return isPermutation ? ordered : undefined
}
