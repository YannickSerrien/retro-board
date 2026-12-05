import { limits, type TimerState } from '@retro-board/shared'
import { useId, useState, type FormEvent } from 'react'
import { formatCountdown, getRemainingMs } from './remainingTime.ts'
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
    <TimerFrame {...props} display={formatCountdown(props.timer.durationMs)} />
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
      display={formatCountdown(remainingMs)}
      timeIsUp={remainingMs === 0}
    />
  )
}

type TimerFrameProps = Omit<TimerPanelProps, 'serverClockOffsetMs'> & {
  display: string
  timeIsUp?: boolean
}

function TimerFrame({
  timer,
  isFacilitator,
  onSetDuration,
  onStart,
  onReset,
  display,
  timeIsUp = false,
}: TimerFrameProps) {
  const headingId = useId()

  return (
    <aside
      className={timeIsUp ? 'timer-panel timer-panel-expired' : 'timer-panel'}
      aria-labelledby={headingId}
    >
      <h2 id={headingId}>Timer</h2>
      <p className="timer-display" role="timer">
        {display}
      </p>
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
      <button type="button" onClick={onStart}>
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
      <button type="submit">Set</button>
    </form>
  )
}
