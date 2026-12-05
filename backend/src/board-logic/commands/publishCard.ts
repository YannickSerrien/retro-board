import { limits } from '@retro-board/shared'
import { pickColourFromSecretHash } from '../authorColour.ts'
import type { StoredCard } from '../boardState.ts'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'
import { toCard } from '../snapshot.ts'

/**
 * Appends the cards to the column in the order given. Each card gets the colour of its author.
 * Rejects the whole command when the author is not on the board, a text is over the length limit or the cards would pass the limit per board.
 */
export const publishCard: BoardCommandHandler<'publishCard'> = (
  board,
  command,
  { newId, participantId },
) => {
  const author = board.participants.find(({ id }) => id === participantId)
  if (!author) return reject('notJoined')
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
    colour: pickColourFromSecretHash(author.secretHash),
    authorId: participantId,
  }))
  const published = { ...board, cards: [...board.cards, ...cards] }
  return accept(
    published,
    cards.map((card) => ({
      type: 'cardPublished',
      card: toCard(published, card, participantId),
    })),
  )
}
