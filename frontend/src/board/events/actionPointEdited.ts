import type { EventReducer } from './eventReducer.ts'

export const actionPointEdited: EventReducer<'actionPointEdited'> = (
  snapshot,
  { actionPoint },
) => ({
  ...snapshot,
  actionPoints: snapshot.actionPoints.map((existing) =>
    existing.id === actionPoint.id ? actionPoint : existing,
  ),
})
