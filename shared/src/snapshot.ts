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
