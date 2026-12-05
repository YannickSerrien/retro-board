import type { Card, ServerMessage } from '@retro-board/shared'
import { describe, expect, test } from 'vitest'
import {
  columnId,
  createTeamBoardWithToken,
  join,
  joinBoard,
  openMeeting,
  selfName,
  useProtocolServer,
} from './harness.ts'

const { connect } = useProtocolServer()

/** Every message in which a card travels: snapshots and card events. */
function cardsIn(messages: ServerMessage[]): Card[] {
  return messages.flatMap((message) => {
    if (message.type === 'snapshot') return message.snapshot.cards
    if (message.type === 'event' && message.event.type === 'cardPublished') {
      return [message.event.card]
    }
    return []
  })
}

describe('the anonymous mode choice', () => {
  test('a board is anonymous when the creator says nothing', async () => {
    const client = await connect()
    const { boardId } = await createTeamBoardWithToken(client)

    expect((await join(client, boardId)).anonymous).toBe(true)
  })

  test('the creator turns it off and every later client sees the board as not anonymous', async () => {
    const creator = await connect()
    const { boardId } = await createTeamBoardWithToken(creator, {
      anonymous: false,
    })

    expect((await join(await connect(), boardId)).anonymous).toBe(false)
  })

  test('the creator turns it on explicitly', async () => {
    const creator = await connect()
    const { boardId } = await createTeamBoardWithToken(creator, {
      anonymous: true,
    })

    expect((await join(await connect(), boardId)).anonymous).toBe(true)
  })
})

/** The fields of a card on an anonymous board. Any other field could name the author. */
const anonymousCardFields = ['colour', 'columnId', 'id', 'own', 'text']

describe('cards on an anonymous board', () => {
  test('a published card reaches another client without its author and not as theirs', async () => {
    const { participant, facilitator, good } = await openMeeting(connect)

    participant.send({ type: 'publishCard', columnId: good, texts: ['Fast'] })

    const { event } = await facilitator.nextMessageOfType('event')
    if (event.type !== 'cardPublished') throw new Error('no card was published')
    expect(event.card).toMatchObject({
      columnId: good,
      text: 'Fast',
      own: false,
    })
    expect(Object.keys(event.card).sort()).toEqual(anonymousCardFields)
  })

  test('the author receives the card flagged as their own, still without a name', async () => {
    const { participant, good } = await openMeeting(connect)

    participant.send({ type: 'publishCard', columnId: good, texts: ['Fast'] })

    const { event } = await participant.nextMessageOfType('event')
    if (event.type !== 'cardPublished') throw new Error('no card was published')
    expect(event.card).toMatchObject({
      columnId: good,
      text: 'Fast',
      own: true,
    })
    expect(Object.keys(event.card).sort()).toEqual(anonymousCardFields)
  })

  test('no message to another client names the author', async () => {
    const { boardId, participant, facilitator, snapshot, good } =
      await openMeeting(connect)
    const authorId = snapshot.selfParticipantId
    const authorName = selfName(snapshot)
    participant.send({ type: 'publishCard', columnId: good, texts: ['Fast'] })
    await facilitator.nextMessageOfType('event')

    const latecomer = await connect()
    await join(latecomer, boardId)

    const cardMessages = [facilitator, latecomer]
      .flatMap((client) => client.allMessages())
      .filter((message) => cardsIn([message]).length > 0)
    expect(cardMessages.length).toBeGreaterThanOrEqual(2)
    const wire = JSON.stringify(cardsIn(cardMessages))
    expect(wire).not.toContain(authorId)
    expect(wire).not.toContain(authorName)
    expect(wire).not.toContain('author')
  })

  test('a snapshot flags only the viewer’s own cards', async () => {
    const author = await connect()
    const other = await connect()
    const { boardId } = await createTeamBoardWithToken(author)
    const { newIdentity, snapshot } = await joinBoard(author, boardId)
    await join(other, boardId)
    await author.nextMessageOfType('event')
    const good = columnId(snapshot, 'Good')
    author.send({ type: 'publishCard', columnId: good, texts: ['Mine'] })
    other.send({ type: 'publishCard', columnId: good, texts: ['Theirs'] })
    await author.nextMessageOfType('event')
    await author.nextMessageOfType('event')

    const returning = await joinBoard(await connect(), boardId, newIdentity)

    expect(
      returning.snapshot.cards.map(({ text, own }) => ({ text, own })),
    ).toEqual([
      { text: 'Mine', own: true },
      { text: 'Theirs', own: false },
    ])
  })
})

describe('cards on a board that is not anonymous', () => {
  test('every client sees the display name of the author', async () => {
    const { participant, facilitator, snapshot, good } = await openMeeting(
      connect,
      { anonymous: false },
    )

    participant.send({ type: 'publishCard', columnId: good, texts: ['Fast'] })

    const expected = {
      type: 'cardPublished',
      card: { text: 'Fast', authorName: selfName(snapshot) },
    }
    expect((await facilitator.nextMessageOfType('event')).event).toMatchObject(
      expected,
    )
    expect((await participant.nextMessageOfType('event')).event).toMatchObject({
      ...expected,
      card: { ...expected.card, own: true },
    })
  })

  test('a later snapshot shows the author’s current name', async () => {
    const { boardId, participant, facilitator, good } = await openMeeting(
      connect,
      { anonymous: false },
    )
    participant.send({ type: 'publishCard', columnId: good, texts: ['Fast'] })
    await facilitator.nextMessageOfType('event')
    participant.send({ type: 'renameSelf', displayName: 'Yannick' })
    await facilitator.nextMessageOfType('event')

    const snapshot = await join(await connect(), boardId)

    expect(snapshot.cards).toMatchObject([
      { text: 'Fast', authorName: 'Yannick', own: false },
    ])
  })
})
