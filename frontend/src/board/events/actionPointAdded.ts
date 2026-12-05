import type { EventReducer } from './eventReducer.ts'

export const actionPointAdded: EventReducer<'actionPointAdded'> = (
  snapshot,
  { actionPoint },
) => ({ ...snapshot, actionPoints: [...snapshot.actionPoints, actionPoint] })
