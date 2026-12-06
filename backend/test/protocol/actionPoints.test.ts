import { limits, type ActionPoint, type Snapshot } from '@retro-board/shared'
import { describe, expect, test } from 'vitest'
import type { BoardState } from '../../src/board-logic/boardState.ts'
import { InMemoryBoardStore } from '../../src/board-store/inMemoryBoardStore.ts'
import type { TestClient } from './testClient.ts'
import {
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
}

/** Opens a board with a facilitator and a participant who have both joined and read every message so far. */
async function openMeeting(): Promise<Meeting> {
  const facilitator = await connect()
  const participant = await connect()
  const { boardId, facilitatorToken } =
    await createTeamBoardWithToken(facilitator)
  await joinAsFacilitator(facilitator, boardId, facilitatorToken)
  await join(participant, boardId)
  await facilitator.nextMessageOfType('event')
  return { boardId, facilitator, participant }
}

/** Adds an action point from the client and returns it as the event the client receives describes it. */
async function addActionPoint(
  client: TestClient,
  fields: { description: string; owner?: string },
): Promise<ActionPoint> {
  client.send({ type: 'addActionPoint', ...fields })
  const message = await client.nextMessageOfType('event')
  if (message.event.type !== 'actionPointAdded') {
    throw new Error(`expected actionPointAdded, received ${message.event.type}`)
  }
  return message.event.actionPoint
}

const invalidCommand = { type: 'rejected', reason: 'invalidCommand' }

describe('adding an action point', () => {
  test('every client on the board receives it', async () => {
    const { facilitator, participant } = await openMeeting()

    participant.send({
      type: 'addActionPoint',
      description: 'Write the runbook',
      owner: 'Curious Otter',
    })

    const expected = {
      type: 'event',
      event: {
        type: 'actionPointAdded',
        actionPoint: {
          description: 'Write the runbook',
          owner: 'Curious Otter',
        },
      },
    }
    expect(await participant.nextMessage()).toMatchObject(expected)
    expect(await facilitator.nextMessage()).toMatchObject(expected)
  })

  test('a description alone is enough', async () => {
    const { participant } = await openMeeting()

    const actionPoint = await addActionPoint(participant, {
      description: 'Fix the build',
    })

    expect(actionPoint).toEqual({
      id: actionPoint.id,
      description: 'Fix the build',
    })
  })

  test('an owner who is not on the board is accepted as free text', async () => {
    const { participant } = await openMeeting()

    participant.send({
      type: 'addActionPoint',
      description: 'Ask finance',
      owner: 'Someone on holiday',
    })

    expect(await participant.nextMessage()).toMatchObject({
      event: { actionPoint: { owner: 'Someone on holiday' } },
    })
  })

  test('a client that joins later sees it in its snapshot', async () => {
    const { boardId, participant } = await openMeeting()
    await addActionPoint(participant, {
      description: 'Write the runbook',
      owner: 'Curious Otter',
    })

    const snapshot: Snapshot = await join(await connect(), boardId)

    expect(snapshot.actionPoints).toMatchObject([
      { description: 'Write the runbook', owner: 'Curious Otter' },
    ])
  })

  test('a due date from the client is not stored or sent', async () => {
    const { boardId, facilitator, participant } = await openMeeting()

    participant.sendRaw(
      JSON.stringify({
        type: 'addActionPoint',
        description: 'Write the runbook',
        dueDate: '2026-12-18',
      }),
    )

    const added = await facilitator.nextMessageOfType('event')
    if (added.event.type !== 'actionPointAdded') throw new Error('no add event')
    const { id } = added.event.actionPoint
    expect(added.event.actionPoint).toEqual({
      id,
      description: 'Write the runbook',
    })
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.actionPoints).toEqual([
      { id, description: 'Write the runbook' },
    ])
  })

  test('a due date from the client is dropped when editing', async () => {
    const { facilitator, participant } = await openMeeting()
    const { id } = await addActionPoint(participant, { description: 'Short' })
    await facilitator.nextMessageOfType('event')

    participant.sendRaw(
      JSON.stringify({
        type: 'editActionPoint',
        actionPointId: id,
        description: 'Longer',
        dueDate: '2026-12-20',
      }),
    )

    const edited = await facilitator.nextMessageOfType('event')
    expect(edited.event).toEqual({
      type: 'actionPointEdited',
      actionPoint: { id, description: 'Longer' },
    })
  })
})

/** A store that holds boards written before the due date was removed: every action point on a loaded board still carries one. */
class StoreWithStoredDueDates extends InMemoryBoardStore {
  override async loadBoard(boardId: string): Promise<BoardState | undefined> {
    const board = await super.loadBoard(boardId)
    return (
      board && { ...board, actionPoints: board.actionPoints.map(withDueDate) }
    )
  }
}

/** Returns the action point with a due date, as boards stored before the due date was removed hold it. */
function withDueDate(actionPoint: ActionPoint): ActionPoint {
  return { ...actionPoint, dueDate: '2026-12-18' } as ActionPoint
}

describe('a board stored with a due date on its action points', () => {
  const { connect: connectToStoredBoards } = useProtocolServer({
    wrapStore: () => new StoreWithStoredDueDates(),
  })

  test('is still loaded and the snapshot leaves the due date out', async () => {
    const participant = await connectToStoredBoards()
    const { boardId } = await createTeamBoardWithToken(participant)
    await join(participant, boardId)
    const { id } = await addActionPoint(participant, {
      description: 'Write the runbook',
      owner: 'Curious Otter',
    })

    const snapshot = await join(await connectToStoredBoards(), boardId)

    expect(snapshot.actionPoints).toEqual([
      { id, description: 'Write the runbook', owner: 'Curious Otter' },
    ])
  })
})

describe('the limits on an action point', () => {
  test('a description of the maximum length is accepted', async () => {
    const { participant } = await openMeeting()

    participant.send({
      type: 'addActionPoint',
      description: 'a'.repeat(limits.actionPointDescription),
    })

    expect(await participant.nextMessage()).toMatchObject({
      event: { type: 'actionPointAdded' },
    })
  })

  test('a description over the maximum length is rejected', async () => {
    const { participant } = await openMeeting()

    participant.send({
      type: 'addActionPoint',
      description: 'a'.repeat(limits.actionPointDescription + 1),
    })

    expect(await participant.nextMessage()).toEqual(invalidCommand)
  })

  test('a blank description is rejected', async () => {
    const { participant } = await openMeeting()

    participant.send({ type: 'addActionPoint', description: '   ' })

    expect(await participant.nextMessage()).toEqual(invalidCommand)
  })

  test('an owner over the maximum length is rejected', async () => {
    const { participant } = await openMeeting()

    participant.send({
      type: 'addActionPoint',
      description: 'Fix the build',
      owner: 'a'.repeat(limits.actionPointOwner + 1),
    })

    expect(await participant.nextMessage()).toEqual(invalidCommand)
  })

  test('the board accepts the maximum number and rejects one more', async () => {
    const { participant } = await openMeeting()
    for (let count = 0; count < limits.actionPointsPerBoard; count++) {
      await addActionPoint(participant, { description: `Point ${count}` })
    }

    participant.send({ type: 'addActionPoint', description: 'One too many' })

    expect(await participant.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'limitReached',
    })
  })

  test('deleting an action point makes room again', async () => {
    const { participant } = await openMeeting()
    const { id: first } = await addActionPoint(participant, {
      description: 'Point 0',
    })
    for (let count = 1; count < limits.actionPointsPerBoard; count++) {
      await addActionPoint(participant, { description: `Point ${count}` })
    }
    participant.send({ type: 'deleteActionPoint', actionPointId: first })
    await participant.nextMessageOfType('event')

    participant.send({ type: 'addActionPoint', description: 'Fits again' })

    expect(await participant.nextMessage()).toMatchObject({
      event: { type: 'actionPointAdded' },
    })
  })
})

describe('editing an action point', () => {
  test('every client receives the new values', async () => {
    const { facilitator, participant } = await openMeeting()
    const { id } = await addActionPoint(participant, {
      description: 'Write the runbook',
      owner: 'Curious Otter',
    })
    await facilitator.nextMessageOfType('event')

    facilitator.send({
      type: 'editActionPoint',
      actionPointId: id,
      description: 'Write and review the runbook',
      owner: 'Brave Falcon',
    })

    const expected = {
      type: 'event',
      event: {
        type: 'actionPointEdited',
        actionPoint: {
          id,
          description: 'Write and review the runbook',
          owner: 'Brave Falcon',
        },
      },
    }
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await participant.nextMessage()).toMatchObject(expected)
  })

  test('leaving out the owner clears it', async () => {
    const { boardId, participant } = await openMeeting()
    const { id } = await addActionPoint(participant, {
      description: 'Write the runbook',
      owner: 'Curious Otter',
    })

    participant.send({
      type: 'editActionPoint',
      actionPointId: id,
      description: 'Write the runbook',
    })
    await participant.nextMessageOfType('event')

    const snapshot = await join(await connect(), boardId)
    expect(snapshot.actionPoints).toEqual([
      { id, description: 'Write the runbook' },
    ])
  })

  test('an edit keeps the position of the action point', async () => {
    const { boardId, participant } = await openMeeting()
    const { id: first } = await addActionPoint(participant, {
      description: 'First',
    })
    await addActionPoint(participant, { description: 'Second' })

    participant.send({
      type: 'editActionPoint',
      actionPointId: first,
      description: 'First, edited',
    })
    await participant.nextMessageOfType('event')

    const snapshot = await join(await connect(), boardId)
    expect(snapshot.actionPoints.map((point) => point.description)).toEqual([
      'First, edited',
      'Second',
    ])
  })

  test('an unknown action point is rejected', async () => {
    const { participant } = await openMeeting()

    participant.send({
      type: 'editActionPoint',
      actionPointId: 'no-such-point',
      description: 'Lost',
    })

    expect(await participant.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'unknownActionPoint',
    })
  })

  test('a description over the maximum length is rejected', async () => {
    const { participant } = await openMeeting()
    const { id } = await addActionPoint(participant, { description: 'Short' })

    participant.send({
      type: 'editActionPoint',
      actionPointId: id,
      description: 'a'.repeat(limits.actionPointDescription + 1),
    })

    expect(await participant.nextMessage()).toEqual(invalidCommand)
  })
})

describe('deleting an action point', () => {
  test('every client is told and the snapshot no longer lists it', async () => {
    const { boardId, facilitator, participant } = await openMeeting()
    const { id } = await addActionPoint(participant, {
      description: 'Obsolete',
    })
    await facilitator.nextMessageOfType('event')

    participant.send({ type: 'deleteActionPoint', actionPointId: id })

    const expected = {
      type: 'event',
      event: { type: 'actionPointDeleted', actionPointId: id },
    }
    expect(await participant.nextMessage()).toMatchObject(expected)
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect((await join(await connect(), boardId)).actionPoints).toEqual([])
  })

  test('an unknown action point is rejected', async () => {
    const { participant } = await openMeeting()

    participant.send({
      type: 'deleteActionPoint',
      actionPointId: 'no-such-point',
    })

    expect(await participant.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'unknownActionPoint',
    })
  })
})

describe('action points on a locked board', () => {
  const boardLocked = { type: 'rejected', reason: 'boardLocked' }

  /** Opens a meeting with one action point, then locks the board and reads the lock event on both clients. */
  async function openLockedMeeting(): Promise<Meeting & { id: string }> {
    const meeting = await openMeeting()
    const { id } = await addActionPoint(meeting.participant, {
      description: 'Write the runbook',
    })
    await meeting.facilitator.nextMessageOfType('event')
    meeting.facilitator.send({ type: 'lockBoard' })
    await meeting.facilitator.nextMessageOfType('event')
    await meeting.participant.nextMessageOfType('event')
    return { ...meeting, id }
  }

  test('add is rejected for a participant and for the facilitator', async () => {
    const { facilitator, participant } = await openLockedMeeting()

    participant.send({ type: 'addActionPoint', description: 'Too late' })
    facilitator.send({ type: 'addActionPoint', description: 'Too late' })

    expect(await participant.nextMessage()).toEqual(boardLocked)
    expect(await facilitator.nextMessage()).toEqual(boardLocked)
  })

  test('edit is rejected', async () => {
    const { participant, id } = await openLockedMeeting()

    participant.send({
      type: 'editActionPoint',
      actionPointId: id,
      description: 'Too late',
    })

    expect(await participant.nextMessage()).toEqual(boardLocked)
  })

  test('delete is rejected', async () => {
    const { participant, id } = await openLockedMeeting()

    participant.send({ type: 'deleteActionPoint', actionPointId: id })

    expect(await participant.nextMessage()).toEqual(boardLocked)
  })

  test('changes are accepted again after the facilitator unlocks', async () => {
    const { facilitator, participant } = await openLockedMeeting()
    facilitator.send({ type: 'unlockBoard' })
    await participant.nextMessageOfType('event')

    participant.send({ type: 'addActionPoint', description: 'Welcome back' })

    expect(await participant.nextMessage()).toMatchObject({
      event: { type: 'actionPointAdded' },
    })
  })
})
