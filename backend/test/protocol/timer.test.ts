import { teamTemplate, type Snapshot } from '@retro-board/shared'
import { describe, expect, test } from 'vitest'
import type { TestClient } from './testClient.ts'
import {
  columnId,
  createTeamBoardWithToken,
  join,
  joinAsFacilitator,
  useProtocolServer,
} from './harness.ts'

const { connect } = useProtocolServer()

const defaultDurationMs = 5 * 60 * 1000
const clockToleranceMs = 5000
const notFacilitator = { type: 'rejected', reason: 'notFacilitator' }

interface Meeting {
  boardId: string
  facilitator: TestClient
  participant: TestClient
  good: string
}

/** Opens a board with a facilitator and a participant who have both joined and read every message so far. */
async function openMeeting(): Promise<Meeting> {
  const facilitator = await connect()
  const participant = await connect()
  const { boardId, facilitatorToken } =
    await createTeamBoardWithToken(facilitator)
  await joinAsFacilitator(facilitator, boardId, facilitatorToken)
  const snapshot = await join(participant, boardId)
  await facilitator.nextMessageOfType('event')
  return { boardId, facilitator, participant, good: columnId(snapshot, 'Good') }
}

/** The timer of the next event the client receives. */
async function nextTimer(client: TestClient) {
  const message = await client.nextMessageOfType('event')
  if (message.event.type !== 'timerChanged') {
    throw new Error(
      `expected a timerChanged event, received ${message.event.type}`,
    )
  }
  return message.event.timer
}

describe('the timer of a new board', () => {
  test('has the duration of the template and is not running', async () => {
    const { boardId } = await openMeeting()

    const snapshot = await join(await connect(), boardId)

    expect(snapshot.timer).toEqual({ durationMs: teamTemplate.timerDurationMs })
    expect(teamTemplate.timerDurationMs).toBe(defaultDurationMs)
  })

  test('is sent with the server time', async () => {
    const { boardId } = await openMeeting()
    const before = Date.now()

    const snapshot = await join(await connect(), boardId)

    expect(snapshot.serverTime).toBeGreaterThanOrEqual(before)
    expect(snapshot.serverTime).toBeLessThanOrEqual(Date.now())
  })
})

describe('starting the timer', () => {
  test('ends the countdown one duration from now, and every client is told', async () => {
    const { facilitator, participant } = await openMeeting()
    const before = Date.now()

    facilitator.send({ type: 'startTimer' })

    for (const client of [facilitator, participant]) {
      const timer = await nextTimer(client)
      expect(timer.durationMs).toBe(defaultDurationMs)
      expect(timer.endsAt).toBeGreaterThanOrEqual(before + defaultDurationMs)
      expect(timer.endsAt).toBeLessThanOrEqual(Date.now() + defaultDurationMs)
    }
  })

  test('is refused for a participant and the timer does not run', async () => {
    const { boardId, participant } = await openMeeting()

    participant.send({ type: 'startTimer' })

    expect(await participant.nextMessage()).toEqual(notFacilitator)
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.timer.endsAt).toBeUndefined()
  })

  test('while a countdown exists keeps its end time', async () => {
    const { boardId, facilitator } = await openMeeting()
    facilitator.send({ type: 'startTimer' })
    const started = await nextTimer(facilitator)

    facilitator.send({ type: 'startTimer' })

    const snapshot = await join(await connect(), boardId)
    expect(snapshot.timer).toEqual(started)
  })
})

describe('resetting the timer', () => {
  test('stops the countdown and every client is told', async () => {
    const { facilitator, participant } = await openMeeting()
    facilitator.send({ type: 'startTimer' })
    await nextTimer(participant)

    facilitator.send({ type: 'resetTimer' })

    await nextTimer(facilitator)
    expect(await nextTimer(facilitator)).toEqual({
      durationMs: defaultDurationMs,
    })
    expect(await nextTimer(participant)).toEqual({
      durationMs: defaultDurationMs,
    })
  })

  test('is refused for a participant and the countdown keeps running', async () => {
    const { boardId, facilitator, participant } = await openMeeting()
    facilitator.send({ type: 'startTimer' })
    await nextTimer(participant)

    participant.send({ type: 'resetTimer' })

    expect(await participant.nextMessage()).toEqual(notFacilitator)
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.timer.endsAt).toBeDefined()
  })

  test('without a countdown changes nothing', async () => {
    const { facilitator, participant } = await openMeeting()

    facilitator.send({ type: 'resetTimer' })
    facilitator.send({ type: 'lockBoard' })

    expect(await participant.nextMessage()).toMatchObject({
      event: { type: 'lockChanged' },
    })
  })

  test('lets the facilitator start the timer again', async () => {
    const { facilitator } = await openMeeting()
    facilitator.send({ type: 'startTimer' })
    await nextTimer(facilitator)
    facilitator.send({ type: 'resetTimer' })
    await nextTimer(facilitator)

    facilitator.send({ type: 'startTimer' })

    expect((await nextTimer(facilitator)).endsAt).toBeDefined()
  })
})

describe('changing the timer duration', () => {
  test('is used by the next start, and every client is told', async () => {
    const { facilitator, participant } = await openMeeting()

    facilitator.send({ type: 'setTimerDuration', durationMs: 90_000 })

    expect(await nextTimer(facilitator)).toEqual({ durationMs: 90_000 })
    expect(await nextTimer(participant)).toEqual({ durationMs: 90_000 })
    facilitator.send({ type: 'startTimer' })
    const timer = await nextTimer(facilitator)
    expect(timer.endsAt).toBeLessThanOrEqual(Date.now() + 90_000)
    expect(timer.endsAt).toBeGreaterThan(Date.now() + 90_000 - clockToleranceMs)
  })

  test('is refused for a participant', async () => {
    const { participant } = await openMeeting()

    participant.send({ type: 'setTimerDuration', durationMs: 90_000 })

    expect(await participant.nextMessage()).toEqual(notFacilitator)
  })

  test('does not move the end of a running countdown', async () => {
    const { boardId, facilitator } = await openMeeting()
    facilitator.send({ type: 'startTimer' })
    const started = await nextTimer(facilitator)

    facilitator.send({ type: 'setTimerDuration', durationMs: 90_000 })

    expect(await nextTimer(facilitator)).toEqual({
      durationMs: 90_000,
      endsAt: started.endsAt,
    })
    expect((await join(await connect(), boardId)).timer.endsAt).toBe(
      started.endsAt,
    )
  })

  test.each([0, 999, 3_600_001, 1.5, -1000])(
    'is refused for %s milliseconds',
    async (durationMs) => {
      const { facilitator } = await openMeeting()

      facilitator.send({ type: 'setTimerDuration', durationMs })

      expect(await facilitator.nextMessage()).toEqual({
        type: 'rejected',
        reason: 'invalidCommand',
      })
    },
  )
})

describe('a client that joins while the timer runs', () => {
  test('sees the end time and the server time', async () => {
    const { boardId, facilitator, participant } = await openMeeting()
    facilitator.send({ type: 'startTimer' })
    const started = await nextTimer(participant)
    participant.close()

    const snapshot: Snapshot = await join(await connect(), boardId)

    expect(snapshot.timer).toEqual(started)
    expect(snapshot.serverTime).toBeLessThan(started.endsAt ?? 0)
  })
})

describe('the timer on a locked board', () => {
  test('can still be set, started and reset by the facilitator', async () => {
    const { facilitator, participant } = await openMeeting()
    facilitator.send({ type: 'lockBoard' })
    await participant.nextMessageOfType('event')

    facilitator.send({ type: 'setTimerDuration', durationMs: 60_000 })
    expect(await nextTimer(participant)).toEqual({ durationMs: 60_000 })
    facilitator.send({ type: 'startTimer' })
    expect((await nextTimer(participant)).endsAt).toBeDefined()
    facilitator.send({ type: 'resetTimer' })
    expect(await nextTimer(participant)).toEqual({ durationMs: 60_000 })
  })
})
