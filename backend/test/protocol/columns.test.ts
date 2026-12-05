import { limits, type Command } from '@retro-board/shared'
import { describe, expect, test } from 'vitest'
import {
  join,
  openMeeting,
  useProtocolServer,
  type Meeting,
} from './harness.ts'

const { connect } = useProtocolServer()

const boardLocked = { type: 'rejected', reason: 'boardLocked' }
const notFacilitator = { type: 'rejected', reason: 'notFacilitator' }
const invalidCommand = { type: 'rejected', reason: 'invalidCommand' }

/** One valid command for each facilitator-only change to the columns and the board title. */
function buildContentCommands({ snapshot, good }: Meeting): Command[] {
  return [
    { type: 'addColumn', title: 'Ideas', description: '' },
    { type: 'editColumn', columnId: good, title: 'Wins', description: '' },
    {
      type: 'reorderColumns',
      columnIds: snapshot.columns.map((column) => column.id).reverse(),
    },
    { type: 'deleteColumn', columnId: good },
    { type: 'renameBoard', title: 'Sprint 42' },
  ]
}

describe('adding a column', () => {
  test('the facilitator adds it after the last column and every client is told', async () => {
    const { boardId, facilitator, participant } = await openMeeting(connect)

    facilitator.send({
      type: 'addColumn',
      title: 'Ideas',
      description: 'Anything goes',
    })

    const expected = {
      type: 'event',
      event: {
        type: 'columnAdded',
        column: { title: 'Ideas', description: 'Anything goes' },
      },
    }
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await participant.nextMessage()).toMatchObject(expected)
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.columns.at(-1)).toMatchObject({
      title: 'Ideas',
      description: 'Anything goes',
    })
  })

  test('a board holds at most ten columns', async () => {
    const { facilitator } = await openMeeting(connect)
    const room = limits.columnsPerBoard - 6
    for (let added = 0; added < room; added++) {
      facilitator.send({ type: 'addColumn', title: 'More', description: '' })
      await facilitator.nextMessageOfType('event')
    }

    facilitator.send({ type: 'addColumn', title: 'Too many', description: '' })

    expect(await facilitator.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'limitReached',
    })
  })
})

describe('editing a column', () => {
  test('the facilitator changes its title and description and every client is told', async () => {
    const { boardId, facilitator, participant, good } =
      await openMeeting(connect)

    facilitator.send({
      type: 'editColumn',
      columnId: good,
      title: 'Went well',
      description: 'What went well?',
    })

    const expected = {
      type: 'event',
      event: {
        type: 'columnEdited',
        column: {
          id: good,
          title: 'Went well',
          description: 'What went well?',
        },
      },
    }
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await participant.nextMessage()).toMatchObject(expected)
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.columns.find((column) => column.id === good)).toMatchObject(
      { title: 'Went well', description: 'What went well?' },
    )
  })

  test('an unknown column is rejected', async () => {
    const { facilitator } = await openMeeting(connect)

    facilitator.send({
      type: 'editColumn',
      columnId: 'no-such-column',
      title: 'Ghost',
      description: '',
    })

    expect(await facilitator.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'unknownColumn',
    })
  })
})

describe('reordering columns', () => {
  test('the facilitator sets the order and every client is told', async () => {
    const { boardId, facilitator, participant, snapshot } =
      await openMeeting(connect)
    const columnIds = snapshot.columns.map((column) => column.id).reverse()

    facilitator.send({ type: 'reorderColumns', columnIds })

    const expected = {
      type: 'event',
      event: { type: 'columnsReordered', columnIds },
    }
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await participant.nextMessage()).toMatchObject(expected)
    const reordered = await join(await connect(), boardId)
    expect(reordered.columns.map((column) => column.id)).toEqual(columnIds)
  })

  test.each([
    ['omits a column', (ids: string[]) => ids.slice(1)],
    ['repeats a column', (ids: string[]) => [...ids.slice(1), ids[1] ?? '']],
    ['names an unknown column', (ids: string[]) => [...ids.slice(1), 'ghost']],
  ])('a list that %s is rejected', async (_name, buildList) => {
    const { facilitator, snapshot } = await openMeeting(connect)
    const columnIds = buildList(snapshot.columns.map((column) => column.id))

    facilitator.send({ type: 'reorderColumns', columnIds })

    expect(await facilitator.nextMessage()).toEqual(invalidCommand)
  })
})

describe('deleting a column', () => {
  test('the facilitator deletes an empty column and every client is told', async () => {
    const { boardId, facilitator, participant, good } =
      await openMeeting(connect)

    facilitator.send({ type: 'deleteColumn', columnId: good })

    const expected = {
      type: 'event',
      event: { type: 'columnDeleted', columnId: good },
    }
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await participant.nextMessage()).toMatchObject(expected)
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.columns.map((column) => column.id)).not.toContain(good)
  })

  test('a column that still has a card is rejected and stays on the board', async () => {
    const { boardId, facilitator, participant, good } =
      await openMeeting(connect)
    participant.send({
      type: 'publishCard',
      columnId: good,
      texts: ['Keep me'],
    })
    await participant.nextMessageOfType('event')
    await facilitator.nextMessageOfType('event')

    facilitator.send({ type: 'deleteColumn', columnId: good })

    expect(await facilitator.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'columnNotEmpty',
    })
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.columns.map((column) => column.id)).toContain(good)
    expect(snapshot.cards).toHaveLength(1)
  })

  test('an unknown column is rejected', async () => {
    const { facilitator } = await openMeeting(connect)

    facilitator.send({ type: 'deleteColumn', columnId: 'no-such-column' })

    expect(await facilitator.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'unknownColumn',
    })
  })
})

describe('renaming the board', () => {
  test('the facilitator renames it and every client is told', async () => {
    const { boardId, facilitator, participant } = await openMeeting(connect)

    facilitator.send({ type: 'renameBoard', title: 'Sprint 42' })

    const expected = {
      type: 'event',
      event: { type: 'boardRenamed', title: 'Sprint 42' },
    }
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await participant.nextMessage()).toMatchObject(expected)
    expect((await join(await connect(), boardId)).title).toBe('Sprint 42')
  })

  test('a title with only spaces is rejected', async () => {
    const { facilitator } = await openMeeting(connect)

    facilitator.send({ type: 'renameBoard', title: '   ' })

    expect(await facilitator.nextMessage()).toEqual(invalidCommand)
  })
})

describe('size limits', () => {
  test('a column title of 50 characters is accepted and 51 is rejected', async () => {
    const { facilitator } = await openMeeting(connect)

    facilitator.send({
      type: 'addColumn',
      title: 'a'.repeat(limits.columnTitle),
      description: '',
    })
    expect(await facilitator.nextMessage()).toMatchObject({ type: 'event' })
    facilitator.send({
      type: 'addColumn',
      title: 'a'.repeat(limits.columnTitle + 1),
      description: '',
    })

    expect(await facilitator.nextMessage()).toEqual(invalidCommand)
  })

  test('a column description of 200 characters is accepted and 201 is rejected', async () => {
    const { facilitator } = await openMeeting(connect)

    facilitator.send({
      type: 'addColumn',
      title: 'Ideas',
      description: 'a'.repeat(limits.columnDescription),
    })
    expect(await facilitator.nextMessage()).toMatchObject({ type: 'event' })
    facilitator.send({
      type: 'addColumn',
      title: 'Ideas',
      description: 'a'.repeat(limits.columnDescription + 1),
    })

    expect(await facilitator.nextMessage()).toEqual(invalidCommand)
  })

  test('a board title of 100 characters is accepted and 101 is rejected', async () => {
    const { facilitator } = await openMeeting(connect)

    facilitator.send({
      type: 'renameBoard',
      title: 'a'.repeat(limits.boardTitle),
    })
    expect(await facilitator.nextMessage()).toMatchObject({ type: 'event' })
    facilitator.send({
      type: 'renameBoard',
      title: 'a'.repeat(limits.boardTitle + 1),
    })

    expect(await facilitator.nextMessage()).toEqual(invalidCommand)
  })
})

describe('the facilitator check', () => {
  test('a participant cannot change the columns or the title', async () => {
    const meeting = await openMeeting(connect)
    const { boardId, participant, snapshot } = meeting

    for (const command of buildContentCommands(meeting)) {
      participant.send(command)
      expect(await participant.nextMessage()).toEqual(notFacilitator)
    }

    const unchanged = await join(await connect(), boardId)
    expect(unchanged.title).toBe(snapshot.title)
    expect(unchanged.columns).toEqual(snapshot.columns)
  })
})

describe('a locked board', () => {
  test('rejects every change to the columns and the title, from the facilitator too', async () => {
    const meeting = await openMeeting(connect)
    const { boardId, facilitator, snapshot } = meeting
    facilitator.send({ type: 'lockBoard' })
    await facilitator.nextMessageOfType('event')

    for (const command of buildContentCommands(meeting)) {
      facilitator.send(command)
      expect(await facilitator.nextMessage()).toEqual(boardLocked)
    }

    const unchanged = await join(await connect(), boardId)
    expect(unchanged.title).toBe(snapshot.title)
    expect(unchanged.columns).toEqual(snapshot.columns)
  })
})
