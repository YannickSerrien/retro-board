import { cardColours, limits } from '@retro-board/shared'
import type { StoredCard } from '../boardState.ts'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'
import { pickFrom } from '../pickFrom.ts'
import { toPublicCard } from '../snapshot.ts'

/**
 * Appends the cards to the column in the order given. Each card gets a random colour from the palette.
 * Rejects the whole command when a text is over the length limit or the cards would pass the limit per board.
 */
export const publishCard: BoardCommandHandler<'publishCard'> = (
  board,
  command,
  { newId, random },
) => {
  if (!board.columns.some((column) => column.id === command.columnId)) {
    return reject('unknownColumn')
  }
  if (command.texts.some((text) => text.length > limits.cardText)) {
    return reject('textTooLong')
  }
  if (board.cards.length + command.texts.length > limits.cardsPerBoard) {
    return reject('limitReached')
  }

  const cards: StoredCard[] = command.texts.map((text) => ({
    id: newId(),
    columnId: command.columnId,
    text,
    colour: pickFrom(cardColours, random),
  }))
  return accept(
    { ...board, cards: [...board.cards, ...cards] },
    cards.map((card) => ({ type: 'cardPublished', card: toPublicCard(card) })),
  )
}
