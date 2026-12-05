import type { TimerState } from '@retro-board/shared'

/**
 * Returns the milliseconds until the countdown ends, or 0 when it has ended.
 * Returns undefined when no countdown exists.
 * The offset is the server clock minus the client clock, so that every client agrees on the end.
 */
export function getRemainingMs(
  timer: TimerState,
  serverClockOffsetMs: number,
  clientNow: number,
): number | undefined {
  if (timer.endsAt === undefined) return undefined
  return Math.max(0, timer.endsAt - (clientNow + serverClockOffsetMs))
}

/** Formats milliseconds as minutes and seconds, for example 04:07. A started second counts as a whole one, so 00:00 shows only when time is up. */
export function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.ceil(milliseconds / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${pad(minutes)}:${pad(seconds)}`
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}
