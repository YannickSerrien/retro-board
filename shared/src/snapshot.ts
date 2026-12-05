import type { Participant } from './participant.ts'
import type { TimerState } from './timer.ts'

export interface Column {
  id: string
  title: string
  /** Empty when the column has no description. */
  description: string
}

export interface Card {
  id: string
  columnId: string
  text: string
  /** One of the card colours, as a CSS hex value. */
  colour: string
}

/** What a person writes about an agreed follow-up. The owner is free text. The due date is a calendar date written as YYYY-MM-DD. */
export interface ActionPointFields {
  description: string
  owner?: string
  dueDate?: string
}

/** An action point with the ID that the server gave it. */
export interface ActionPoint extends ActionPointFields {
  id: string
}

/**
 * The full board state as one participant sees it. Cards are in publish order.
 * The participants are those with at least one open connection.
 */
export interface Snapshot {
  boardId: string
  version: number
  title: string
  columns: Column[]
  cards: Card[]
  /** In the order the action points were added. */
  actionPoints: ActionPoint[]
  participants: Participant[]
  selfParticipantId: string
  /** True while the facilitator has locked the board. */
  locked: boolean
  /** True when the viewer may use facilitator-only commands. */
  isFacilitator: boolean
  timer: TimerState
  /** The server clock in epoch milliseconds when the snapshot was built. Clients use it to correct for a client clock that differs from the server clock. */
  serverTime: number
}
