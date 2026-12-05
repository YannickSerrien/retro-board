import type { Card, Snapshot } from '@retro-board/shared'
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
  cards: renameAuthor(snapshot, participantId, displayName),
})

/**
 * Returns the cards with the new author name on the cards of the participant.
 * A card names its author only by display name, and the names on a board are unique, so the old name finds the cards.
 */
function renameAuthor(
  { participants, cards }: Snapshot,
  participantId: string,
  displayName: string,
): Card[] {
  const oldName = participants.find(
    ({ id }) => id === participantId,
  )?.displayName
  return cards.map((card) =>
    card.authorName !== undefined && card.authorName === oldName
      ? { ...card, authorName: displayName }
      : card,
  )
}
