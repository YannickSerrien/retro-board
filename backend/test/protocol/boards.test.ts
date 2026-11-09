import { describe, expect, test } from 'vitest'
import { createTeamBoard, join, useProtocolServer } from './harness.ts'

const { connect } = useProtocolServer()

describe('creating a board', () => {
  test('the board opens with the team template columns', async () => {
    const facilitator = await connect()

    const boardId = await createTeamBoard(facilitator)
    const snapshot = await join(facilitator, boardId)

    expect(snapshot).toMatchObject({
      boardId,
      title: 'Retrospective',
      cards: [],
    })
    expect(snapshot.columns.map((column) => column.title)).toEqual([
      'Happiness',
      'Good',
      'Bad',
      'Start',
      'Stop',
      'Kudos',
    ])
  })

  test('a board from an unknown template is rejected', async () => {
    const client = await connect()

    client.send({ type: 'createBoard', templateId: 'no-such-template' })

    expect(await client.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'unknownTemplate',
    })
  })
})

describe('joining a board', () => {
  test('an unknown board is rejected', async () => {
    const client = await connect()

    client.send({ type: 'join', boardId: 'no-such-board' })

    expect(await client.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'unknownBoard',
    })
  })
})
