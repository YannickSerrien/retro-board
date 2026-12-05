import { cardColours, limits, type Command } from '@retro-board/shared'
import { describe, expect, test } from 'vitest'
import {
  join,
  openMeeting,
  useProtocolServer,
  type Meeting,
} from './harness.ts'
import type { TestClient } from './testClient.ts'

const { connect } = useProtocolServer()

const boardLocked = { type: 'rejected', reason: 'boardLocked' }
const notAuthor = { type: 'rejected', reason: 'notAuthor' }
const unknownCard = { type: 'rejected', reason: 'unknownCard' }
const invalidCommand = { type: 'rejected', reason: 'invalidCommand' }

/** A meeting with a second participant and a card that the first participant wrote. */
interface CardMeeting extends Meeting {
  /** The participant who wrote the card. */
  author: TestClient
  /** A participant who did not write the card. */
  other: TestClient
  cardId: string
}

/** Opens a meeting in which the participant has published one card and every client has read the event. */
async function openMeetingWithCard(): Promise<CardMeeting> {
  const meeting = await openMeeting(connect)
  const { boardId, facilitator, participant, good } = meeting
  const other = await connect()
  await join(other, boardId)
  await facilitator.nextMessageOfType('event')
  await participant.nextMessageOfType('event')

  participant.send({ type: 'publishCard', columnId: good, texts: ['Fast'] })
  const published = await participant.nextMessageOfType('event')
  await facilitator.nextMessageOfType('event')
  await other.nextMessageOfType('event')
  if (published.event.type !== 'cardPublished') {
    throw new Error(`expected cardPublished, received ${published.event.type}`)
  }
  return {
    ...meeting,
    author: participant,
    other,
    cardId: published.event.card.id,
  }
}

describe('editing a card', () => {
  test('the author changes its text and every client is told', async () => {
    const { boardId, author, facilitator, other, cardId } =
      await openMeetingWithCard()

    author.send({ type: 'editCard', cardId, text: 'Faster' })

    const expected = {
      type: 'event',
      event: { type: 'cardEdited', cardId, text: 'Faster' },
    }
    expect(await author.nextMessage()).toMatchObject(expected)
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await other.nextMessage()).toMatchObject(expected)
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.cards).toMatchObject([{ id: cardId, text: 'Faster' }])
  })

  test('another participant is rejected and nobody else is told', async () => {
    const { author, facilitator, other, cardId } = await openMeetingWithCard()

    other.send({ type: 'editCard', cardId, text: 'Hijacked' })
    author.send({ type: 'editCard', cardId, text: 'Mine' })

    expect(await other.nextMessage()).toEqual(notAuthor)
    expect(await facilitator.nextMessage()).toMatchObject({
      event: { type: 'cardEdited', text: 'Mine' },
    })
  })

  test('the facilitator cannot edit the card of someone else', async () => {
    const { facilitator, cardId } = await openMeetingWithCard()

    facilitator.send({ type: 'editCard', cardId, text: 'Hijacked' })

    expect(await facilitator.nextMessage()).toEqual(notAuthor)
  })

  test('an unknown card is rejected', async () => {
    const { author } = await openMeetingWithCard()

    author.send({ type: 'editCard', cardId: 'no-such-card', text: 'Lost' })

    expect(await author.nextMessage()).toEqual(unknownCard)
  })

  test('an empty text and a text over the limit are rejected', async () => {
    const { author, cardId } = await openMeetingWithCard()

    author.send({ type: 'editCard', cardId, text: '' })
    author.send({
      type: 'editCard',
      cardId,
      text: 'x'.repeat(limits.cardText + 1),
    })

    expect(await author.nextMessage()).toEqual(invalidCommand)
    expect(await author.nextMessage()).toEqual(invalidCommand)
  })
})

describe('recolouring a card', () => {
  const newColour = cardColours[0]

  test('the author changes its colour and every client is told', async () => {
    const { boardId, author, other, cardId } = await openMeetingWithCard()
    const colour = cardColours[1]

    author.send({ type: 'recolourCard', cardId, colour })

    const expected = {
      type: 'event',
      event: { type: 'cardRecoloured', cardId, colour },
    }
    expect(await author.nextMessage()).toMatchObject(expected)
    expect(await other.nextMessage()).toMatchObject(expected)
    const snapshot = await join(await connect(), boardId)
    expect(snapshot.cards).toMatchObject([{ id: cardId, colour }])
  })

  test('another participant and the facilitator are rejected', async () => {
    const { facilitator, other, cardId } = await openMeetingWithCard()

    other.send({ type: 'recolourCard', cardId, colour: newColour })
    facilitator.send({ type: 'recolourCard', cardId, colour: newColour })

    expect(await other.nextMessage()).toEqual(notAuthor)
    expect(await facilitator.nextMessage()).toEqual(notAuthor)
  })

  test('an unknown card is rejected', async () => {
    const { author } = await openMeetingWithCard()

    author.send({
      type: 'recolourCard',
      cardId: 'no-such-card',
      colour: newColour,
    })

    expect(await author.nextMessage()).toEqual(unknownCard)
  })

  test('a colour outside the palette is rejected', async () => {
    const { author, cardId } = await openMeetingWithCard()

    author.send({ type: 'recolourCard', cardId, colour: '#000000' as never })

    expect(await author.nextMessage()).toEqual(invalidCommand)
  })
})

describe('deleting a card', () => {
  test('the author removes it and every client is told', async () => {
    const { boardId, author, facilitator, other, cardId } =
      await openMeetingWithCard()

    author.send({ type: 'deleteCard', cardId })

    const expected = {
      type: 'event',
      event: { type: 'cardDeleted', cardId },
    }
    expect(await author.nextMessage()).toMatchObject(expected)
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await other.nextMessage()).toMatchObject(expected)
    expect((await join(await connect(), boardId)).cards).toEqual([])
  })

  test('another participant is rejected and the card stays', async () => {
    const { boardId, other, cardId } = await openMeetingWithCard()

    other.send({ type: 'deleteCard', cardId })

    expect(await other.nextMessage()).toEqual(notAuthor)
    expect((await join(await connect(), boardId)).cards).toHaveLength(1)
  })

  test('the facilitator removes the card of someone else', async () => {
    const { boardId, author, facilitator, cardId } = await openMeetingWithCard()

    facilitator.send({ type: 'deleteCard', cardId })

    const expected = {
      type: 'event',
      event: { type: 'cardDeleted', cardId },
    }
    expect(await facilitator.nextMessage()).toMatchObject(expected)
    expect(await author.nextMessage()).toMatchObject(expected)
    expect((await join(await connect(), boardId)).cards).toEqual([])
  })

  test('an unknown card is rejected', async () => {
    const { facilitator } = await openMeetingWithCard()

    facilitator.send({ type: 'deleteCard', cardId: 'no-such-card' })

    expect(await facilitator.nextMessage()).toEqual(unknownCard)
  })

  test('an empty column can be deleted once its card is gone', async () => {
    const { facilitator, author, good, cardId } = await openMeetingWithCard()
    author.send({ type: 'deleteCard', cardId })
    await facilitator.nextMessageOfType('event')

    facilitator.send({ type: 'deleteColumn', columnId: good })

    expect(await facilitator.nextMessage()).toMatchObject({
      event: { type: 'columnDeleted', columnId: good },
    })
  })
})

describe('a locked board', () => {
  /** One valid command for each way to change a card. */
  function buildCardCommands(cardId: string): Command[] {
    return [
      { type: 'editCard', cardId, text: 'Too late' },
      { type: 'recolourCard', cardId, colour: cardColours[0] },
      { type: 'deleteCard', cardId },
    ]
  }

  test('rejects editing, recolouring and deleting from the author', async () => {
    const { author, facilitator, cardId } = await openMeetingWithCard()
    facilitator.send({ type: 'lockBoard' })
    await author.nextMessageOfType('event')

    for (const command of buildCardCommands(cardId)) {
      author.send(command)
      expect(await author.nextMessage()).toEqual(boardLocked)
    }
  })

  test('rejects deleting a card from the facilitator too', async () => {
    const { facilitator, cardId } = await openMeetingWithCard()
    facilitator.send({ type: 'lockBoard' })
    await facilitator.nextMessageOfType('event')

    facilitator.send({ type: 'deleteCard', cardId })

    expect(await facilitator.nextMessage()).toEqual(boardLocked)
  })

  test('accepts the changes again after the board is unlocked', async () => {
    const { author, facilitator, cardId } = await openMeetingWithCard()
    facilitator.send({ type: 'lockBoard' })
    await author.nextMessageOfType('event')
    facilitator.send({ type: 'unlockBoard' })
    await author.nextMessageOfType('event')

    author.send({ type: 'editCard', cardId, text: 'Welcome back' })

    expect(await author.nextMessage()).toMatchObject({
      event: { type: 'cardEdited', text: 'Welcome back' },
    })
  })
})
