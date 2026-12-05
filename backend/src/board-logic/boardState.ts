import type { ActionPoint, Column, TimerState } from '@retro-board/shared'

/** A published card as stored. It may hold data that participants must not see. */
export interface StoredCard {
  id: string
  columnId: string
  text: string
  /** One of the card colours, as a CSS hex value. */
  colour: string
  /** The ID of the participant who published the card. Clients see it only as an own-card flag, or as the author's display name. */
  authorId: string
}

/** A participant as stored. The secret hash must never reach a client. */
export interface StoredParticipant {
  id: string
  displayName: string
  secretHash: string
  /** True once the participant joined with the facilitator token. */
  isFacilitator: boolean
}

/** The full stored state of one board, including data that no participant may see. */
export interface BoardState {
  id: string
  version: number
  /** The hash of the facilitator token. The token itself is never stored. */
  facilitatorTokenHash: string
  title: string
  /** True when no card shows its author. Fixed when the board is created. */
  anonymous: boolean
  /** True while the facilitator has locked the board. */
  locked: boolean
  timer: TimerState
  columns: Column[]
  cards: StoredCard[]
  /** In the order the action points were added. They hold nothing that a participant may not see. */
  actionPoints: ActionPoint[]
  participants: StoredParticipant[]
}
