import { limits, templates } from '@retro-board/shared'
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

  test.each(templates)(
    'the $id template opens with its title and columns',
    async (template) => {
      const creator = await connect()
      creator.send({ type: 'createBoard', templateId: template.id })
      const { boardId } = await creator.nextMessageOfType('boardCreated')

      const snapshot = await join(creator, boardId)

      expect(snapshot.title).toBe(template.title)
      expect(
        snapshot.columns.map(({ title, description }) => ({
          title,
          description,
        })),
      ).toEqual(template.columns)
    },
  )

  test('the facilitator sets the title when creating the board', async () => {
    const creator = await connect()
    creator.send({
      type: 'createBoard',
      templateId: 'blank',
      title: 'Sprint 42',
    })
    const { boardId } = await creator.nextMessageOfType('boardCreated')

    const snapshot = await join(creator, boardId)

    expect(snapshot.title).toBe('Sprint 42')
  })

  test('a title of 100 characters is accepted and 101 is rejected', async () => {
    const creator = await connect()

    creator.send({
      type: 'createBoard',
      templateId: 'blank',
      title: 'a'.repeat(limits.boardTitle),
    })
    expect(await creator.nextMessage()).toMatchObject({ type: 'boardCreated' })
    creator.send({
      type: 'createBoard',
      templateId: 'blank',
      title: 'a'.repeat(limits.boardTitle + 1),
    })
    expect(await creator.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'invalidCommand',
    })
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
