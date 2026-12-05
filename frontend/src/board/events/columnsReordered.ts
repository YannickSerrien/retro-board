import type { Column } from '@retro-board/shared'
import type { EventReducer } from './eventReducer.ts'

/** Orders the columns by the event's IDs. A column the event does not list goes last, in its current order. */
export const columnsReordered: EventReducer<'columnsReordered'> = (
  snapshot,
  { columnIds },
) => ({
  ...snapshot,
  columns: snapshot.columns.toSorted(
    (first, second) =>
      positionOf(columnIds, first) - positionOf(columnIds, second),
  ),
})

function positionOf(columnIds: string[], column: Column): number {
  const index = columnIds.indexOf(column.id)
  return index === -1 ? columnIds.length : index
}
