import type { EventReducer } from './eventReducer.ts'

export const columnEdited: EventReducer<'columnEdited'> = (
  snapshot,
  { column },
) => ({
  ...snapshot,
  columns: snapshot.columns.map((existing) =>
    existing.id === column.id ? column : existing,
  ),
})
