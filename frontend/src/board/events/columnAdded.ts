import type { EventReducer } from './eventReducer.ts'

export const columnAdded: EventReducer<'columnAdded'> = (
  snapshot,
  { column },
) => ({ ...snapshot, columns: [...snapshot.columns, column] })
