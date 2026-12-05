import type { EventReducer } from './eventReducer.ts'

export const lockChanged: EventReducer<'lockChanged'> = (
  snapshot,
  { locked },
) => ({ ...snapshot, locked })
