/**
 * The shared countdown of a board.
 * `endsAt` is set from the moment the facilitator starts the timer until the facilitator resets it, also after it reached zero.
 */
export interface TimerState {
  durationMs: number
  /** The end of the countdown in epoch milliseconds of the server clock. */
  endsAt?: number
}
