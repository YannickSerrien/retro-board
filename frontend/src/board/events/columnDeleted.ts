import type { EventReducer } from './eventReducer.ts'

export const columnDeleted: EventReducer<'columnDeleted'> = (
  snapshot,
  { columnId },
) => ({
  ...snapshot,
  columns: snapshot.columns.filter(({ id }) => id !== columnId),
})
