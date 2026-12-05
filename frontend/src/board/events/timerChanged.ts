import type { EventReducer } from './eventReducer.ts'

export const timerChanged: EventReducer<'timerChanged'> = (
  snapshot,
  { timer },
) => ({ ...snapshot, timer })
