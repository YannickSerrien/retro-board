import { describe, expect, test } from 'vitest'
import {
  columnId,
  createTeamBoard,
  joinBoard,
  skipToSnapshot,
  useProtocolServer,
} from './harness.ts'
import { RacingBoardStore } from './racingBoardStore.ts'

let racing: RacingBoardStore
const { connect } = useProtocolServer({
  wrapStore: (store) => (racing = new RacingBoardStore(store)),
})

describe('two commands at the same moment', () => {
  test('both are applied and every client sees both cards', async () => {
    const alice = await connect()
    const bob = await connect()
    const boardId = await createTeamBoard(alice)
    const { snapshot } = await joinBoard(alice, boardId)
    await joinBoard(bob, boardId)
    await alice.nextMessageOfType('event')
    const good = columnId(snapshot, 'Good')

    racing.holdNextLoads(2)
    alice.send({ type: 'publishCard', columnId: good, texts: ['From Alice'] })
    bob.send({ type: 'publishCard', columnId: good, texts: ['From Bob'] })

    const seenByAlice = [
      await alice.nextMessageOfType('event'),
      await alice.nextMessageOfType('event'),
    ]
    const seenByBob = [
      await bob.nextMessageOfType('event'),
      await bob.nextMessageOfType('event'),
    ]
    const latecomer = await connect()
    const final = (await joinBoard(latecomer, boardId)).snapshot
    expect(final.cards.map((card) => card.text).sort()).toEqual([
      'From Alice',
      'From Bob',
    ])
    for (const seen of [seenByAlice, seenByBob]) {
      expect(seen.map((message) => message.version).sort()).toEqual([
        snapshot.version + 2,
        snapshot.version + 3,
      ])
    }
  })

  test('several first joins at once each get a snapshot', async () => {
    const boardId = await createTeamBoard(await connect())
    const joiners = await Promise.all([connect(), connect(), connect()])

    racing.holdNextLoads(joiners.length)
    joiners.forEach((joiner) => joiner.send({ type: 'join', boardId }))
    // events about the other joiners may arrive before the snapshot
    const replies = await Promise.all(joiners.map(skipToSnapshot))

    const participantIds = replies.map(
      ({ snapshot }) => snapshot.selfParticipantId,
    )
    expect(new Set(participantIds).size).toBe(joiners.length)
  })
})

describe('a save that loses the version check', () => {
  test('is tried again up to 3 times', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)
    const { snapshot } = await joinBoard(client, boardId)
    const good = columnId(snapshot, 'Good')

    racing.conflictNextSaves(3)
    client.send({
      type: 'publishCard',
      columnId: good,
      texts: ['Gets through'],
    })

    expect(await client.nextMessage()).toMatchObject({
      type: 'event',
      event: { type: 'cardPublished', card: { text: 'Gets through' } },
    })
  })

  test('is rejected as busy after the 3rd retry, and the board stays unchanged', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)
    const { snapshot } = await joinBoard(client, boardId)
    const good = columnId(snapshot, 'Good')

    racing.conflictNextSaves(4)
    client.send({ type: 'publishCard', columnId: good, texts: ['Too late'] })

    expect(await client.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'busy',
    })
    const reply = await joinBoard(await connect(), boardId)
    expect(reply.snapshot.cards).toEqual([])
  })
})
