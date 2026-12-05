/** A participant closed their last connection to the board. The participant stays on the board and can return. */
export interface ParticipantLeftEvent {
  type: 'participantLeft'
  participantId: string
}
