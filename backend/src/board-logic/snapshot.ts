import type { Card, Participant, Snapshot } from '@retro-board/shared'
import type { BoardState, StoredCard, StoredParticipant } from './boardState.ts'
import { isFacilitator } from './facilitator.ts'

/** Who receives a snapshot, and who is on the board at that moment. */
export interface SnapshotAudience {
  viewerId: string
  presentParticipantIds: ReadonlySet<string>
  /** The server clock in epoch milliseconds. */
  now: number
}

/** Builds the view of the board that one participant may see. */
export function toSnapshot(
  board: BoardState,
  { viewerId, presentParticipantIds, now }: SnapshotAudience,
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
    timer: board.timer,
    serverTime: now,
  }
}

/** Copies only the card fields that every participant may see. */
export function toPublicCard(card: StoredCard): Card {
  return {
    id: card.id,
    columnId: card.columnId,
    text: card.text,
    colour: card.colour,
  }
}

/** Copies only the participant fields that every participant may see. */
export function toPublicParticipant(
  participant: StoredParticipant,
): Participant {
  return { id: participant.id, displayName: participant.displayName }
}
