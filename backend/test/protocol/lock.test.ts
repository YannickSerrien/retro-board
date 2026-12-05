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

const boardLocked = { type: 'rejected', reason: 'boardLocked' }
const notFacilitator = { type: 'rejected', reason: 'notFacilitator' }

describe('locking a board', () => {
  test('the facilitator locks it and every client is told', async () => {
    const { facilitator, participant } = await openMeeting()

    facilitator.send({ type: 'lockBoard' })

    const expected = {
      type: 'event',
      event: { type: 'lockChanged', locked: true },
    }
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await participant.nextMessage()).toMatchObject(expected)
  })

  test('a participant cannot lock it and the board stays editable', async () => {
    const { facilitator, participant, good } = await openMeeting()

    participant.send({ type: 'lockBoard' })
    participant.send({
      type: 'publishCard',
      columnId: good,
      text: 'Still open',
    })

    expect(await participant.nextMessage()).toEqual(notFacilitator)
    expect(await facilitator.nextMessage()).toMatchObject({
      event: { type: 'cardPublished', card: { text: 'Still open' } },
    })
  })

  test('a client that joins a locked board sees it as locked', async () => {
    const { boardId, facilitator } = await openMeeting()
    facilitator.send({ type: 'lockBoard' })
    await facilitator.nextMessageOfType('event')

    const snapshot = await join(await connect(), boardId)

    expect(snapshot.locked).toBe(true)
  })

  test('locking a locked board changes nothing', async () => {
    const { facilitator, participant } = await openMeeting()
    facilitator.send({ type: 'lockBoard' })
    await facilitator.nextMessageOfType('event')

    facilitator.send({ type: 'lockBoard' })
    facilitator.send({ type: 'unlockBoard' })

    expect(await facilitator.nextMessage()).toMatchObject({
      event: { type: 'lockChanged', locked: false },
    })
    expect(await participant.nextMessageOfType('event')).toMatchObject({
      event: { locked: true },
    })
    expect(await participant.nextMessageOfType('event')).toMatchObject({
      event: { locked: false },
    })
  })
})

describe('a locked board', () => {
  test('rejects a card from a participant', async () => {
    const { facilitator, participant, good } = await openMeeting()
    facilitator.send({ type: 'lockBoard' })
    await participant.nextMessageOfType('event')

    participant.send({ type: 'publishCard', columnId: good, text: 'Too late' })

    expect(await participant.nextMessage()).toEqual(boardLocked)
  })

  test('rejects a card from the facilitator too', async () => {
    const { facilitator, good } = await openMeeting()
    facilitator.send({ type: 'lockBoard' })
    await facilitator.nextMessageOfType('event')

    facilitator.send({ type: 'publishCard', columnId: good, text: 'Too late' })

    expect(await facilitator.nextMessage()).toEqual(boardLocked)
  })

  test('still lets a participant rename themselves', async () => {
    const { facilitator, participant } = await openMeeting()
    facilitator.send({ type: 'lockBoard' })
    await participant.nextMessageOfType('event')

    participant.send({ type: 'renameSelf', displayName: 'Yannick' })

    expect(await participant.nextMessage()).toMatchObject({
      event: { type: 'participantRenamed', displayName: 'Yannick' },
    })
  })

  test('cannot be unlocked by a participant', async () => {
    const { facilitator, participant } = await openMeeting()
    facilitator.send({ type: 'lockBoard' })
    await participant.nextMessageOfType('event')

    participant.send({ type: 'unlockBoard' })

    expect(await participant.nextMessage()).toEqual(notFacilitator)
  })
})

describe('unlocking a board', () => {
  test('lets cards through again and tells every client', async () => {
    const { facilitator, participant, good } = await openMeeting()
    facilitator.send({ type: 'lockBoard' })
    await participant.nextMessageOfType('event')
    facilitator.send({ type: 'unlockBoard' })
    expect(await participant.nextMessage()).toMatchObject({
      event: { type: 'lockChanged', locked: false },
    })

    participant.send({
      type: 'publishCard',
      columnId: good,
      text: 'Welcome back',
    })

    expect(await participant.nextMessage()).toMatchObject({
      event: { type: 'cardPublished', card: { text: 'Welcome back' } },
    })
  })
})
