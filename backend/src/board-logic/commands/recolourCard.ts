import { authorOnly } from '../cardAuthor.ts'
import { accept, type BoardCommandHandler } from '../commandResult.ts'

/** Gives a card another colour. Only the author may do this. */
export const recolourCard: BoardCommandHandler<'recolourCard'> = authorOnly(
  (board, { cardId, colour }) =>
    accept(
      {
        ...board,
        cards: board.cards.map((card) =>
          card.id === cardId ? { ...card, colour } : card,
        ),
      },
      [{ type: 'cardRecoloured', cardId, colour }],
    ),
)
