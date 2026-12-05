import type { EventReducer } from './eventReducer.ts'

export const participantJoined: EventReducer<'participantJoined'> = (
  snapshot,
  { participant },
) => ({
  ...snapshot,
  participants: [
    ...snapshot.participants.filter(({ id }) => id !== participant.id),
    participant,
  ],
})
