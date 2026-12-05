import type { EventReducer } from './eventReducer.ts'

export const participantLeft: EventReducer<'participantLeft'> = (
  snapshot,
  { participantId },
) => ({
  ...snapshot,
  participants: snapshot.participants.filter(({ id }) => id !== participantId),
})
