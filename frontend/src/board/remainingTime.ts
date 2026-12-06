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

const lowShareThreshold = 0.2

/** How urgent the countdown looks: plenty of time, under 20 percent left, or none left. */
export type TimerTone = 'normal' | 'low' | 'expired'

/** Returns the part of the total duration that is left, from 0 to 1. */
export function getRemainingShare(
  remainingMs: number,
  durationMs: number,
): number {
  if (durationMs <= 0) return 0
  return Math.min(1, remainingMs / durationMs)
}

/** Maps the remaining share of the duration to a tone. */
export function getTimerTone(remainingShare: number): TimerTone {
  if (remainingShare <= 0) return 'expired'
  return remainingShare < lowShareThreshold ? 'low' : 'normal'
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
