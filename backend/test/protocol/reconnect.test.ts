import { limits, type EventMessage } from '@retro-board/shared'
import { describe, expect, test } from 'vitest'
import type { TestClient } from './testClient.ts'
import {
  columnId,
  createTeamBoard,
  joinBoard,
  skipToSnapshot,
  useProtocolServer,
} from './harness.ts'

const { connect } = useProtocolServer()

const maxFrameBytes = 32 * 1024

async function publishCard(
  client: TestClient,
  column: string,
  text: string,
): Promise<EventMessage> {
  client.send({ type: 'publishCard', columnId: column, texts: [text] })
  return client.nextMessageOfType('event')
}

describe('reconnecting', () => {
  test('a returning client gets the same identity and the cards it missed', async () => {
    const alice = await connect()
    const bob = await connect()
    const boardId = await createTeamBoard(alice)
    const { newIdentity, snapshot } = await joinBoard(alice, boardId)
    await joinBoard(bob, boardId)
    await alice.nextMessageOfType('event')
    const good = columnId(snapshot, 'Good')

    alice.close()
    await bob.nextMessageOfType('event')
    await publishCard(bob, good, 'Written while Alice was offline')
    const returning = await connect()
    const reply = await joinBoard(returning, boardId, newIdentity)

    expect(reply.newIdentity).toBeUndefined()
    expect(reply.snapshot.selfParticipantId).toBe(newIdentity?.participantId)
    expect(reply.snapshot.cards).toMatchObject([
      { text: 'Written while Alice was offline' },
    ])
    expect(reply.snapshot.participants).toHaveLength(2)
  })

  test('the other clients see the participant leave and return', async () => {
    const alice = await connect()
    const bob = await connect()
    const boardId = await createTeamBoard(alice)
    const { newIdentity } = await joinBoard(alice, boardId)
    await joinBoard(bob, boardId)
    await alice.nextMessageOfType('event')

    alice.close()
    const left = await bob.nextMessageOfType('event')
    const returning = await connect()
    await joinBoard(returning, boardId, newIdentity)
    const joined = await bob.nextMessageOfType('event')

    expect(left.event).toEqual({
      type: 'participantLeft',
      participantId: newIdentity?.participantId,
    })
    expect(joined.event).toMatchObject({
      type: 'participantJoined',
      participant: { id: newIdentity?.participantId },
    })
  })
})

describe('event versions', () => {
  test('each change carries the version after it, one higher than the last', async () => {
    const alice = await connect()
    const bob = await connect()
    const boardId = await createTeamBoard(alice)
    const { snapshot } = await joinBoard(alice, boardId)
    const good = columnId(snapshot, 'Good')

    await joinBoard(bob, boardId)
    const joined = await alice.nextMessageOfType('event')
    const first = await publishCard(bob, good, 'One')
    const second = await publishCard(bob, good, 'Two')

    expect([joined.version, first.version, second.version]).toEqual([
      snapshot.version + 1,
      snapshot.version + 2,
      snapshot.version + 3,
    ])
  })

  test('a participant leaving and returning does not change the version', async () => {
    const alice = await connect()
    const bob = await connect()
    const boardId = await createTeamBoard(alice)
    await joinBoard(alice, boardId)
    const bobFirstJoin = await joinBoard(bob, boardId)
    await alice.nextMessageOfType('event')

    bob.close()
    const left = await alice.nextMessageOfType('event')
    const returning = await connect()
    await joinBoard(returning, boardId, bobFirstJoin.newIdentity)
    const joined = await alice.nextMessageOfType('event')

    expect(left.version).toBe(bobFirstJoin.snapshot.version)
    expect(joined.version).toBe(bobFirstJoin.snapshot.version)
  })

  test('a client that missed events joins again and gets a snapshot with all of them', async () => {
    const alice = await connect()
    const bob = await connect()
    const boardId = await createTeamBoard(alice)
    const { newIdentity, snapshot } = await joinBoard(alice, boardId)
    await joinBoard(bob, boardId)
    await alice.nextMessageOfType('event')
    const good = columnId(snapshot, 'Good')
    await publishCard(bob, good, 'One')
    const last = await publishCard(bob, good, 'Two')

    alice.send({ type: 'join', boardId, identity: newIdentity })
    const recovered = await skipToSnapshot(alice)

    expect(recovered.snapshot.version).toBe(last.version)
    expect(recovered.snapshot.cards.map((card) => card.text)).toEqual([
      'One',
      'Two',
    ])
    expect(recovered.snapshot.selfParticipantId).toBe(
      newIdentity?.participantId,
    )
  })
})

describe('ping', () => {
  test('a joined client can ping and gets no reply', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)
    await joinBoard(client, boardId)

    client.send({ type: 'ping' })
    client.send({ type: 'renameSelf', displayName: 'Ada' })

    expect(await client.nextMessage()).toMatchObject({
      type: 'event',
      event: { type: 'participantRenamed' },
    })
  })
})

describe('large messages', () => {
  test('a snapshot over 32 KB arrives in chunks that fit a frame and hold every card', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)
    const { snapshot } = await joinBoard(client, boardId)
    const good = columnId(snapshot, 'Good')
    const texts = Array.from({ length: limits.cardsPerBoard }, (_, index) =>
      `${index}`.padEnd(limits.cardText, 'x'),
    )
    for (const text of texts) await publishCard(client, good, text)
    const framesBeforeRejoin = client.allFrames().length

    const reply = await joinBoard(client, boardId)

    const snapshotFrames = client.allFrames().slice(framesBeforeRejoin)
    expect(snapshotFrames.length).toBeGreaterThan(1)
    snapshotFrames.forEach((frame) => {
      expect(Buffer.byteLength(frame)).toBeLessThanOrEqual(maxFrameBytes)
    })
    expect(reply.snapshot.cards.map((card) => card.text)).toEqual(texts)
  })

  test('a message under 32 KB is one frame', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)

    await joinBoard(client, boardId)

    expect(client.allFrames()).toHaveLength(2)
  })
})
