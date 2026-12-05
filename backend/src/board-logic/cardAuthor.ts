import type { BoardState, StoredCard } from './boardState.ts'
import { isFacilitator } from './facilitator.ts'
import {
  reject,
  type BoardCommandContext,
  type BoardCommandHandler,
  type BoardCommandType,
} from './commandResult.ts'
import type { CommandOfType } from '@retro-board/shared'

type CardCommandType = Extract<
  BoardCommandType,
  'editCard' | 'recolourCard' | 'deleteCard'
>

type MayChangeCard = (
  board: BoardState,
  card: StoredCard,
  context: BoardCommandContext,
) => boolean

/**
 * Wraps a card handler so that it runs only for the author of the card.
 * Any other participant is rejected as notAuthor, and a card that does not exist as unknownCard.
 */
export function authorOnly<T extends CardCommandType>(
  handler: BoardCommandHandler<T>,
): BoardCommandHandler<T> {
  return guardCard(handler, (_board, card, { participantId }) =>
    isAuthor(card, participantId),
  )
}

/** Like authorOnly, and a facilitator may change any card too. */
export function authorOrFacilitator<T extends CardCommandType>(
  handler: BoardCommandHandler<T>,
): BoardCommandHandler<T> {
  return guardCard(
    handler,
    (board, card, { participantId }) =>
      isAuthor(card, participantId) || isFacilitator(board, participantId),
  )
}

/**
 * Wraps a card handler with the card lookup and the author check.
 * A card that does not exist is rejected as unknownCard, and a participant that mayChange refuses as notAuthor.
 */
function guardCard<T extends CardCommandType>(
  handler: BoardCommandHandler<T>,
  mayChange: MayChangeCard,
): BoardCommandHandler<T> {
  return (board, command: CommandOfType<T>, context) => {
    const card = board.cards.find(({ id }) => id === command.cardId)
    if (!card) return reject('unknownCard')
    return mayChange(board, card, context)
      ? handler(board, command, context)
      : reject('notAuthor')
  }
}

function isAuthor(card: StoredCard, participantId: string): boolean {
  return card.authorId === participantId
}
