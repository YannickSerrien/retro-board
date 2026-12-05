import type { EventReducer } from './eventReducer.ts'

export const boardRenamed: EventReducer<'boardRenamed'> = (
  snapshot,
  { title },
) => ({ ...snapshot, title })
