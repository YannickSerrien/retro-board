import { cardColours, type CardColour } from '@retro-board/shared'
import type { StoredCard } from '../boardState.ts'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'
import { toCard } from '../snapshot.ts'

export const publishCard: BoardCommandHandler<'publishCard'> = (
  board,
  command,
  { newId, random, participantId },
) => {
  if (!board.columns.some((column) => column.id === command.columnId)) {
    return reject('unknownColumn')
  }

  const card: StoredCard = {
    id: newId(),
    columnId: command.columnId,
    text: command.text,
    colour: pickCardColour(random),
    authorId: participantId,
  }
  const published = { ...board, cards: [...board.cards, card] }
  return accept(published, [
    { type: 'cardPublished', card: toCard(published, card, participantId) },
  ])
}

/** Picks one colour of the palette. The number from random decides which one. */
function pickCardColour(random: () => number): CardColour {
  const colour = cardColours[Math.floor(random() * cardColours.length)]
  if (!colour) throw new Error('the card colour palette is empty')
  return colour
}
