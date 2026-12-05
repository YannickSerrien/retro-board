import { describe, expect, test } from 'vitest'
import {
  columnId,
  createTeamBoard,
  join,
  useProtocolServer,
} from './harness.ts'

const { connect } = useProtocolServer()

describe('publishing a card', () => {
  test('every client on the board receives the card', async () => {
    const author = await connect()
    const reader = await connect()
    const boardId = await createTeamBoard(author)
    await join(author, boardId)
    const snapshot = await join(reader, boardId)
    await author.nextMessageOfType('event')
    const good = columnId(snapshot, 'Good')

    author.send({ type: 'publishCard', columnId: good, text: 'Fast reviews' })

    const expected = {
      type: 'event',
      version: snapshot.version + 1,
      event: {
        type: 'cardPublished',
        card: { columnId: good, text: 'Fast reviews' },
      },
    }
    expect(await author.nextMessage()).toMatchObject(expected)
    expect(await reader.nextMessage()).toMatchObject(expected)
  })

  test('a client that joins later sees the card in its snapshot', async () => {
    const author = await connect()
    const boardId = await createTeamBoard(author)
    const good = columnId(await join(author, boardId), 'Good')
    author.send({ type: 'publishCard', columnId: good, text: 'Fast reviews' })
    await author.nextMessageOfType('event')

    const latecomer = await connect()
    const snapshot = await join(latecomer, boardId)

    expect(snapshot.cards).toMatchObject([
      { columnId: good, text: 'Fast reviews' },
    ])
  })

  test('a card before joining a board is rejected', async () => {
    const client = await connect()

    client.send({ type: 'publishCard', columnId: 'any', text: 'Hello' })

    expect(await client.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'notJoined',
    })
  })

  test('a card for an unknown column is rejected for the sender only', async () => {
    const author = await connect()
    const reader = await connect()
    const boardId = await createTeamBoard(author)
    const good = columnId(await join(author, boardId), 'Good')
    await join(reader, boardId)
    await author.nextMessageOfType('event')

    author.send({
      type: 'publishCard',
      columnId: 'no-such-column',
      text: 'Lost',
    })
    author.send({ type: 'publishCard', columnId: good, text: 'Found' })

    expect(await author.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'unknownColumn',
    })
    expect(await reader.nextMessage()).toMatchObject({
      event: { card: { text: 'Found' } },
    })
  })
})
