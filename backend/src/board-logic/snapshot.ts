import type {
  ActionPoint,
  BoardEvent,
  Card,
  Participant,
  Snapshot,
} from '@retro-board/shared'
import type { BoardState, StoredCard, StoredParticipant } from './boardState.ts'
import { buildActionPoint } from './actionPoint.ts'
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
    anonymous: board.anonymous,
    columns: board.columns,
    cards: board.cards.map((card) => toCard(board, card, viewerId)),
    actionPoints: board.actionPoints.map(toPublicActionPoint),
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

/**
 * Builds the card as the viewer may see it.
 * A card on an anonymous board never names its author. The viewer only learns whether the card is their own.
 */
export function toCard(
  board: BoardState,
  card: StoredCard,
  viewerId: string,
): Card {
  const { id, columnId, text, colour } = card
  const publicCard: Card = {
    id,
    columnId,
    text,
    colour,
    own: card.authorId === viewerId,
  }
  const author = board.participants.find(({ id }) => id === card.authorId)
  return board.anonymous || !author
    ? publicCard
    : { ...publicCard, authorName: author.displayName }
}

/** Builds the event as the viewer may see it. Pass the board as it is after the event. */
export function toRecipientEvent(
  board: BoardState,
  event: BoardEvent,
  viewerId: string,
): BoardEvent {
  if (event.type !== 'cardPublished') return event
  const card = board.cards.find(({ id }) => id === event.card.id)
  return card ? { ...event, card: toCard(board, card, viewerId) } : event
}

/** Copies only the participant fields that every participant may see. */
export function toPublicParticipant(
  participant: StoredParticipant,
): Participant {
  return { id: participant.id, displayName: participant.displayName }
}

/** Copies only the action point fields that exist today. A board stored with a due date on an action point does not send it. */
function toPublicActionPoint(actionPoint: ActionPoint): ActionPoint {
  return buildActionPoint(actionPoint.id, actionPoint)
}
