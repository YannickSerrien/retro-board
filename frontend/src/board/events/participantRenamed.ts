import type { EventReducer } from './eventReducer.ts'

export const participantRenamed: EventReducer<'participantRenamed'> = (
  snapshot,
  { participantId, displayName },
) => ({
  ...snapshot,
  participants: snapshot.participants.map((participant) =>
    participant.id === participantId
      ? { ...participant, displayName }
      : participant,
  ),
})
