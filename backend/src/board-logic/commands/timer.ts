import type { TimerState } from '@retro-board/shared'
import { isFacilitator } from '../facilitator.ts'
import type { BoardState } from '../boardState.ts'
import {
  accept,
  reject,
  type BoardCommandHandler,
  type CommandResult,
} from '../commandResult.ts'

/** Sets the duration of the next countdown. Only a facilitator may do this. A running countdown keeps its end time. */
export const setTimerDuration: BoardCommandHandler<'setTimerDuration'> = (
  board,
  { durationMs },
  { participantId },
) => {
  if (!isFacilitator(board, participantId)) return reject('notFacilitator')
  return changeTimer(board, { ...board.timer, durationMs })
}

/** Starts the countdown. Only a facilitator may do this. Starting a countdown that exists changes nothing. */
export const startTimer: BoardCommandHandler<'startTimer'> = (
  board,
  _command,
  { participantId, now },
) => {
  if (!isFacilitator(board, participantId)) return reject('notFacilitator')
  if (board.timer.endsAt !== undefined) return accept(board, [])

  return changeTimer(board, {
    durationMs: board.timer.durationMs,
    endsAt: now + board.timer.durationMs,
  })
}

/** Stops the countdown. Only a facilitator may do this. Resetting a timer without a countdown changes nothing. */
export const resetTimer: BoardCommandHandler<'resetTimer'> = (
  board,
  _command,
  { participantId },
) => {
  if (!isFacilitator(board, participantId)) return reject('notFacilitator')
  if (board.timer.endsAt === undefined) return accept(board, [])

  return changeTimer(board, { durationMs: board.timer.durationMs })
}

/** Accepts the new timer and announces it. Returns the same board when the timer is equal. */
function changeTimer(board: BoardState, timer: TimerState): CommandResult {
  if (
    timer.durationMs === board.timer.durationMs &&
    timer.endsAt === board.timer.endsAt
  ) {
    return accept(board, [])
  }
  return accept({ ...board, timer }, [{ type: 'timerChanged', timer }])
}
