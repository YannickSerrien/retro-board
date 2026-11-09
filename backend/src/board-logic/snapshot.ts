import type { Card, Snapshot } from '@retro-board/shared'
import type { BoardState, StoredCard } from './boardState.ts'

/** Builds the view of the board that one participant may see. */
export function toSnapshot(board: BoardState): Snapshot {
  return {
    boardId: board.id,
    version: board.version,
    title: board.title,
    columns: board.columns,
    cards: board.cards.map(toPublicCard),
  }
}

/** Copies only the card fields that every participant may see. */
export function toPublicCard(card: StoredCard): Card {
  return { id: card.id, columnId: card.columnId, text: card.text }
}
