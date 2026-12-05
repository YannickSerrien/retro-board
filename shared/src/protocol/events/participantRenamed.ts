/** A participant changed their display name. */
export interface ParticipantRenamedEvent {
  type: 'participantRenamed'
  participantId: string
  displayName: string
}
