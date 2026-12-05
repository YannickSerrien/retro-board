import { authorOnly } from '../cardAuthor.ts'
import { accept, type BoardCommandHandler } from '../commandResult.ts'

/** Replaces the text of a card. Only the author may do this. */
export const editCard: BoardCommandHandler<'editCard'> = authorOnly(
  (board, { cardId, text }) =>
    accept(
      {
        ...board,
        cards: board.cards.map((card) =>
          card.id === cardId ? { ...card, text } : card,
        ),
      },
      [{ type: 'cardEdited', cardId, text }],
    ),
)
