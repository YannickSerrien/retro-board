import type { TimerState } from '../../timer.ts'

/** The facilitator changed the duration, started the countdown or reset it. */
export interface TimerChangedEvent {
  type: 'timerChanged'
  timer: TimerState
}
