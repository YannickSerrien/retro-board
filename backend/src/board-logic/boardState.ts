import type { Column } from '@retro-board/shared'

/** A published card as stored. It may hold data that participants must not see. */
export interface StoredCard {
  id: string
  columnId: string
  text: string
}

/** A participant as stored. The secret hash must never reach a client. */
export interface StoredParticipant {
  id: string
  displayName: string
  secretHash: string
}

/** The full stored state of one board, including data that no participant may see. */
export interface BoardState {
  id: string
  version: number
  title: string
  columns: Column[]
  cards: StoredCard[]
  participants: StoredParticipant[]
}
