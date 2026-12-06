import { cardColours, limits, type Card } from '@retro-board/shared'
import { describe, expect, test } from 'vitest'
import {
  columnId,
  createTeamBoard,
  join,
  joinBoard,
  openMeeting,
  useProtocolServer,
} from './harness.ts'
import type { TestClient } from './testClient.ts'

const { connect } = useProtocolServer()

const invalidCommand = { type: 'rejected', reason: 'invalidCommand' }

/** Reads the next events and returns the cards they publish. */
async function receiveCards(
  client: TestClient,
  count: number,
): Promise<Card[]> {
  const cards: Card[] = []
  while (cards.length < count) {
    const { event } = await client.nextMessageOfType('event')
    if (event.type !== 'cardPublished') throw new Error('expected a card')
    cards.push(event.card)
  }
  return cards
}

/** Reads the next event and returns the card it publishes. */
async function receiveCard(client: TestClient): Promise<Card> {
  const [card] = await receiveCards(client, 1)
  if (!card) throw new Error('no card was received')
  return card
}

describe('publishing a card', () => {
  test('every client on the board receives the card', async () => {
    const author = await connect()
    const reader = await connect()
    const boardId = await createTeamBoard(author)
    await join(author, boardId)
    const snapshot = await join(reader, boardId)
    await author.nextMessageOfType('event')
    const good = columnId(snapshot, 'Good')

    author.send({
      type: 'publishCard',
      columnId: good,
      texts: ['Fast reviews'],
    })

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
    author.send({
      type: 'publishCard',
      columnId: good,
      texts: ['Fast reviews'],
    })
    await author.nextMessageOfType('event')

    const latecomer = await connect()
    const snapshot = await join(latecomer, boardId)

    expect(snapshot.cards).toMatchObject([
      { columnId: good, text: 'Fast reviews' },
    ])
  })

  test('a card before joining a board is rejected', async () => {
    const client = await connect()

    client.send({ type: 'publishCard', columnId: 'any', texts: ['Hello'] })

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
      texts: ['Lost'],
    })
    author.send({ type: 'publishCard', columnId: good, texts: ['Found'] })

    expect(await author.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'unknownColumn',
    })
    expect(await reader.nextMessage()).toMatchObject({
      event: { card: { text: 'Found' } },
    })
  })
})

describe('publishing many cards in one command', () => {
  test('every client receives each card in the order given, under one board version', async () => {
    const { participant, facilitator, snapshot, good } =
      await openMeeting(connect)

    participant.send({
      type: 'publishCard',
      columnId: good,
      texts: ['First', 'Second', 'Third'],
    })

    for (const client of [participant, facilitator]) {
      const messages = [
        await client.nextMessageOfType('event'),
        await client.nextMessageOfType('event'),
        await client.nextMessageOfType('event'),
      ]
      expect(messages.map(({ version }) => version)).toEqual([
        snapshot.version + 1,
        snapshot.version + 1,
        snapshot.version + 1,
      ])
      expect(messages.map(({ event }) => event)).toMatchObject([
        { type: 'cardPublished', card: { columnId: good, text: 'First' } },
        { type: 'cardPublished', card: { columnId: good, text: 'Second' } },
        { type: 'cardPublished', card: { columnId: good, text: 'Third' } },
      ])
    }
  })

  test('a client that joins later sees the cards in publish order', async () => {
    const { participant, boardId, good } = await openMeeting(connect)
    participant.send({
      type: 'publishCard',
      columnId: good,
      texts: ['First', 'Second'],
    })
    await participant.nextMessageOfType('event')
    await participant.nextMessageOfType('event')

    const snapshot = await join(await connect(), boardId)

    expect(snapshot.cards.map(({ text }) => text)).toEqual(['First', 'Second'])
  })

  test('a command without any card is rejected', async () => {
    const { participant, good } = await openMeeting(connect)

    participant.send({ type: 'publishCard', columnId: good, texts: [] })

    expect(await participant.nextMessage()).toEqual(invalidCommand)
  })
})

describe('the colour of a card', () => {
  test('a published card gets a colour from the shared palette', async () => {
    const { participant, good } = await openMeeting(connect)

    participant.send({ type: 'publishCard', columnId: good, texts: ['Nice'] })

    expect(cardColours).toContain((await receiveCard(participant)).colour)
  })

  test('all cards of one author share a colour across columns and publish commands', async () => {
    const { participant, snapshot, good } = await openMeeting(connect)
    const bad = columnId(snapshot, 'Bad')

    participant.send({ type: 'publishCard', columnId: good, texts: ['A', 'B'] })
    participant.send({ type: 'publishCard', columnId: bad, texts: ['C'] })
    participant.send({ type: 'publishCard', columnId: good, texts: ['D'] })

    const colours = (await receiveCards(participant, 4)).map(
      ({ colour }) => colour,
    )
    expect(new Set(colours).size).toBe(1)
  })

  test('a participant who reconnects with the same identity publishes in the same colour', async () => {
    const first = await connect()
    const boardId = await createTeamBoard(first)
    const { newIdentity, snapshot } = await joinBoard(first, boardId)
    const good = columnId(snapshot, 'Good')
    first.send({ type: 'publishCard', columnId: good, texts: ['Before'] })
    const before = await receiveCard(first)
    first.close()

    const returning = await connect()
    await joinBoard(returning, boardId, newIdentity)
    returning.send({ type: 'publishCard', columnId: good, texts: ['After'] })

    expect((await receiveCard(returning)).colour).toBe(before.colour)
  })

  test('a new card gets the author colour after the author recoloured an older card', async () => {
    const { participant, good } = await openMeeting(connect)
    participant.send({ type: 'publishCard', columnId: good, texts: ['First'] })
    const first = await receiveCard(participant)
    const otherColour = cardColours.find((colour) => colour !== first.colour)
    if (!otherColour) throw new Error('the palette has one colour only')
    participant.send({
      type: 'recolourCard',
      cardId: first.id,
      colour: otherColour,
    })
    await participant.nextMessageOfType('event')

    participant.send({ type: 'publishCard', columnId: good, texts: ['Second'] })

    expect((await receiveCard(participant)).colour).toBe(first.colour)
  })

  test('the colour stays the same in the snapshot of a later client', async () => {
    const { participant, boardId, good } = await openMeeting(connect)
    participant.send({ type: 'publishCard', columnId: good, texts: ['Blue?'] })
    const published = await receiveCards(participant, 1)

    const snapshot = await join(await connect(), boardId)

    expect(snapshot.cards).toEqual(
      published.map((card) => ({ ...card, own: false })),
    )
  })
})

describe('the limits on cards', () => {
  test('a card of exactly the text limit is accepted', async () => {
    const { participant, good } = await openMeeting(connect)

    participant.send({
      type: 'publishCard',
      columnId: good,
      texts: ['a'.repeat(limits.cardText)],
    })

    expect(await participant.nextMessage()).toMatchObject({
      event: { type: 'cardPublished' },
    })
  })

  test('a card over the text limit is rejected and nothing is published', async () => {
    const { participant, facilitator, good } = await openMeeting(connect)

    participant.send({
      type: 'publishCard',
      columnId: good,
      texts: ['Fine', 'a'.repeat(limits.cardText + 1)],
    })
    participant.send({ type: 'publishCard', columnId: good, texts: ['Next'] })

    expect(await participant.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'textTooLong',
    })
    expect(await participant.nextMessage()).toMatchObject({
      event: { card: { text: 'Next' } },
    })
    expect(await facilitator.nextMessage()).toMatchObject({
      event: { card: { text: 'Next' } },
    })
  })

  test('a card that is only white space is rejected', async () => {
    const { participant, good } = await openMeeting(connect)

    participant.send({ type: 'publishCard', columnId: good, texts: ['  \n '] })

    expect(await participant.nextMessage()).toEqual(invalidCommand)
  })

  test('the cards publish up to the limit per board and the next one is rejected', async () => {
    const { participant, good } = await openMeeting(connect)
    const fullBatch = Array.from(
      { length: limits.cardsPerBoard },
      (_, i) => `${i}`,
    )
    participant.send({ type: 'publishCard', columnId: good, texts: fullBatch })
    await receiveCards(participant, fullBatch.length)

    participant.send({
      type: 'publishCard',
      columnId: good,
      texts: ['One more'],
    })

    expect(await participant.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'limitReached',
    })
  })

  test('a command that would pass the card limit is rejected as a whole', async () => {
    const { participant, good } = await openMeeting(connect)
    const almostFull = Array.from(
      { length: limits.cardsPerBoard - 1 },
      (_, i) => `${i}`,
    )
    participant.send({ type: 'publishCard', columnId: good, texts: almostFull })
    await receiveCards(participant, almostFull.length)

    participant.send({ type: 'publishCard', columnId: good, texts: ['A', 'B'] })
    participant.send({ type: 'publishCard', columnId: good, texts: ['Last'] })

    expect(await participant.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'limitReached',
    })
    expect(await participant.nextMessage()).toMatchObject({
      event: { card: { text: 'Last' } },
    })
  })

  test('a command with more cards than the board limit is rejected', async () => {
    const { participant, good } = await openMeeting(connect)

    participant.send({
      type: 'publishCard',
      columnId: good,
      texts: Array.from({ length: limits.cardsPerBoard + 1 }, () => 'x'),
    })

    expect(await participant.nextMessage()).toEqual(invalidCommand)
  })
})
