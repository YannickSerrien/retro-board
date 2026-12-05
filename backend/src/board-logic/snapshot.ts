import type { Card, Participant, Snapshot } from '@retro-board/shared'
import type { BoardState, StoredCard, StoredParticipant } from './boardState.ts'
import { isFacilitator } from './facilitator.ts'

/** Who receives a snapshot, and who is on the board at that moment. */
export interface SnapshotAudience {
  viewerId: string
  presentParticipantIds: ReadonlySet<string>
}

/** Builds the view of the board that one participant may see. */
export function toSnapshot(
  board: BoardState,
  { viewerId, presentParticipantIds }: SnapshotAudience,
): Snapshot {
  return {
    boardId: board.id,
    version: board.version,
    title: board.title,
    columns: board.columns,
    cards: board.cards.map(toPublicCard),
    actionPoints: board.actionPoints,
    participants: board.participants
      .filter((participant) => presentParticipantIds.has(participant.id))
      .map(toPublicParticipant),
    selfParticipantId: viewerId,
    locked: board.locked,
    isFacilitator: isFacilitator(board, viewerId),
  }
}

/** Copies only the card fields that every participant may see. */
export function toPublicCard(card: StoredCard): Card {
  return { id: card.id, columnId: card.columnId, text: card.text }
}

/** Copies only the participant fields that every participant may see. */
export function toPublicParticipant(
  participant: StoredParticipant,
): Participant {
  return { id: participant.id, displayName: participant.displayName }
}
