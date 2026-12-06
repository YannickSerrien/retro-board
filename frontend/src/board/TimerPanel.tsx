import { limits, type TimerState } from '@retro-board/shared'
import { useId, useState, type FormEvent } from 'react'
import {
  formatCountdown,
  getRemainingMs,
  getRemainingShare,
  getTimerTone,
} from './remainingTime.ts'
import { useNow } from './useNow.ts'

const tickIntervalMs = 250
const msPerMinute = 60_000

interface TimerPanelProps {
  timer: TimerState
  serverClockOffsetMs: number
  isFacilitator: boolean
  onSetDuration: (durationMs: number) => void
  onStart: () => void
  onReset: () => void
}

/** Shows the shared countdown to everyone, and its controls to a facilitator. */
export function TimerPanel({ serverClockOffsetMs, ...props }: TimerPanelProps) {
  return props.timer.endsAt === undefined ? (
    <TimerFrame {...props} remainingMs={props.timer.durationMs} />
  ) : (
    <RunningTimerPanel {...props} serverClockOffsetMs={serverClockOffsetMs} />
  )
}

/** Counts down to the end time. It mounts when a countdown starts, so its clock never starts stale. */
function RunningTimerPanel({ serverClockOffsetMs, ...props }: TimerPanelProps) {
  const now = useNow(tickIntervalMs)
  const remainingMs = getRemainingMs(props.timer, serverClockOffsetMs, now) ?? 0

  return (
    <TimerFrame
      {...props}
      remainingMs={remainingMs}
      timeIsUp={remainingMs === 0}
    />
  )
}

type TimerFrameProps = Omit<TimerPanelProps, 'serverClockOffsetMs'> & {
  remainingMs: number
  timeIsUp?: boolean
}

function TimerFrame({
  timer,
  isFacilitator,
  onSetDuration,
  onStart,
  onReset,
  remainingMs,
  timeIsUp = false,
}: TimerFrameProps) {
  const headingId = useId()

  return (
    <aside className="timer-panel" aria-labelledby={headingId}>
      <h2 id={headingId}>Timer</h2>
      <p className="timer-display" role="timer">
        {formatCountdown(remainingMs)}
      </p>
      <TimerBar remainingMs={remainingMs} durationMs={timer.durationMs} />
      {timeIsUp && <p role="alert">Time is up.</p>}
      {isFacilitator && (
        <TimerControls
          timer={timer}
          onSetDuration={onSetDuration}
          onStart={onStart}
          onReset={onReset}
        />
      )}
    </aside>
  )
}

interface TimerBarProps {
  remainingMs: number
  durationMs: number
}

/** A bar that shrinks with the time left. It repeats the countdown visually and stays out of the accessibility tree. */
function TimerBar({ remainingMs, durationMs }: TimerBarProps) {
  const share = getRemainingShare(remainingMs, durationMs)

  return (
    <div
      className={`timer-bar timer-bar-${getTimerTone(share)}`}
      aria-hidden="true"
    >
      <div className="timer-bar-fill" style={{ width: `${share * 100}%` }} />
    </div>
  )
}

type TimerControlsProps = Pick<
  TimerPanelProps,
  'timer' | 'onSetDuration' | 'onStart' | 'onReset'
>

/** Offers reset while a countdown exists, and duration and start otherwise. */
function TimerControls({
  timer,
  onSetDuration,
  onStart,
  onReset,
}: TimerControlsProps) {
  if (timer.endsAt !== undefined) {
    return (
      <button type="button" onClick={onReset}>
        Reset timer
      </button>
    )
  }

  return (
    <>
      <DurationForm
        key={timer.durationMs}
        currentDurationMs={timer.durationMs}
        onSetDuration={onSetDuration}
      />
      <button type="button" className="button-primary" onClick={onStart}>
        Start timer
      </button>
    </>
  )
}

interface DurationFormProps {
  currentDurationMs: number
  onSetDuration: (durationMs: number) => void
}

/** Sends the duration in whole milliseconds when it differs from the current one. */
function DurationForm({ currentDurationMs, onSetDuration }: DurationFormProps) {
  const [minutes, setMinutes] = useState(
    String(currentDurationMs / msPerMinute),
  )

  function submit(event: FormEvent) {
    event.preventDefault()
    const durationMs = Math.round(Number(minutes) * msPerMinute)
    if (durationMs !== currentDurationMs) onSetDuration(durationMs)
  }

  return (
    <form className="timer-duration" onSubmit={submit}>
      <label>
        Minutes
        <input
          type="number"
          aria-label="Timer minutes"
          min={limits.timerDurationMinMs / msPerMinute}
          max={limits.timerDurationMaxMs / msPerMinute}
          step="any"
          required
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
        />
      </label>
      <button type="submit">Set</button>
    </form>
  )
}
