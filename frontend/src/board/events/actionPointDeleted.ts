import type { EventReducer } from './eventReducer.ts'

export const actionPointDeleted: EventReducer<'actionPointDeleted'> = (
  snapshot,
  { actionPointId },
) => ({
  ...snapshot,
  actionPoints: snapshot.actionPoints.filter(({ id }) => id !== actionPointId),
})
