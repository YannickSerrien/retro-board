import { newId } from '../../ids.ts'
import type { StoredCard } from '../boardState.ts'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'
import { toPublicCard } from '../snapshot.ts'

export const publishCard: BoardCommandHandler<'publishCard'> = (
  board,
  command,
) => {
  if (!board.columns.some((column) => column.id === command.columnId)) {
    return reject('unknownColumn')
  }

  const card: StoredCard = {
    id: newId(),
    columnId: command.columnId,
    text: command.text,
  }
  return accept({ ...board, cards: [...board.cards, card] }, [
    { type: 'cardPublished', card: toPublicCard(card) },
  ])
}
