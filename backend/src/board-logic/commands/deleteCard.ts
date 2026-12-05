import { authorOrFacilitator } from '../cardAuthor.ts'
import { accept, type BoardCommandHandler } from '../commandResult.ts'

/** Removes a card. Only its author and a facilitator may do this. */
export const deleteCard: BoardCommandHandler<'deleteCard'> =
  authorOrFacilitator((board, { cardId }) =>
    accept({ ...board, cards: board.cards.filter(({ id }) => id !== cardId) }, [
      { type: 'cardDeleted', cardId },
    ]),
  )
