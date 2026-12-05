import type { Participant } from '../../participant.ts'

/** A participant opened their first connection to the board. A client adds or replaces the participant in its list. */
export interface ParticipantJoinedEvent {
  type: 'participantJoined'
  participant: Participant
}
