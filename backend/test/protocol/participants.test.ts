import { limits, type Snapshot } from '@retro-board/shared'
import { describe, expect, test } from 'vitest'
import type { TestClient } from './testClient.ts'
import {
  createTeamBoard,
  join,
  joinBoard,
  selfName,
  useProtocolServer,
} from './harness.ts'

const { connect } = useProtocolServer()

/** Joins the board the given number of times without an identity, so that each join adds a participant. */
async function joinAsNewParticipants(
  client: TestClient,
  boardId: string,
  count: number,
): Promise<Snapshot[]> {
  const snapshots: Snapshot[] = []
  for (let joined = 0; joined < count; joined++) {
    snapshots.push(await join(client, boardId))
  }
  return snapshots
}

describe('joining without a participant identity', () => {
  test('the participant gets an identity and a funny name', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)

    const reply = await joinBoard(client, boardId)

    const { newIdentity, snapshot } = reply
    expect(newIdentity?.participantId).toBeTruthy()
    expect(newIdentity?.participantSecret).toBeTruthy()
    expect(snapshot.selfParticipantId).toBe(newIdentity?.participantId)
    expect(snapshot.participants.map((participant) => participant.id)).toEqual([
      newIdentity?.participantId,
    ])
    expect(selfName(snapshot)).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/)
  })
})

describe('joining with a participant identity', () => {
  test('the participant keeps the name and gets no new identity', async () => {
    const first = await connect()
    const boardId = await createTeamBoard(first)
    const { newIdentity, snapshot } = await joinBoard(first, boardId)
    first.close()

    const returning = await connect()
    const reply = await joinBoard(returning, boardId, newIdentity)

    expect(reply.newIdentity).toBeUndefined()
    expect(reply.snapshot.selfParticipantId).toBe(newIdentity?.participantId)
    expect(reply.snapshot.participants).toEqual(snapshot.participants)
  })

  test('a wrong secret creates a new participant', async () => {
    const owner = await connect()
    const boardId = await createTeamBoard(owner)
    const { newIdentity } = await joinBoard(owner, boardId)
    if (!newIdentity) throw new Error('the first join issued no identity')

    const impostor = await connect()
    const reply = await joinBoard(impostor, boardId, {
      participantId: newIdentity.participantId,
      participantSecret: 'wrong-secret',
    })

    expect(reply.newIdentity?.participantId).not.toBe(newIdentity.participantId)
    expect(reply.snapshot.selfParticipantId).toBe(
      reply.newIdentity?.participantId,
    )
    expect(reply.snapshot.participants).toHaveLength(2)
  })
})

describe('display names', () => {
  test('every new participant gets a name that is unique on the board', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)

    const snapshots = await joinAsNewParticipants(
      client,
      boardId,
      limits.participantsPerBoard,
    )

    const lowerCaseNames = snapshots.map((snapshot) =>
      selfName(snapshot).toLowerCase(),
    )
    expect(new Set(lowerCaseNames).size).toBe(limits.participantsPerBoard)
  })

  test('a rename reaches every client on the board', async () => {
    const renamer = await connect()
    const observer = await connect()
    const boardId = await createTeamBoard(renamer)
    const { snapshot } = await joinBoard(renamer, boardId)
    await joinBoard(observer, boardId)
    await renamer.nextMessageOfType('event')

    renamer.send({ type: 'renameSelf', displayName: 'Yannick' })

    const expected = {
      type: 'event',
      version: snapshot.version + 2,
      event: {
        type: 'participantRenamed',
        participantId: snapshot.selfParticipantId,
        displayName: 'Yannick',
      },
    }
    expect(await renamer.nextMessage()).toEqual(expected)
    expect(await observer.nextMessage()).toEqual(expected)
  })

  test('a client that joins after a rename sees the new name', async () => {
    const renamer = await connect()
    const boardId = await createTeamBoard(renamer)
    await join(renamer, boardId)
    renamer.send({ type: 'renameSelf', displayName: 'Yannick' })
    await renamer.nextMessageOfType('event')

    const latecomer = await connect()
    const snapshot = await join(latecomer, boardId)

    expect(snapshot.participants.map((p) => p.displayName)).toContain('Yannick')
  })
})

describe('renaming', () => {
  test('a name that another participant uses is rejected, ignoring case', async () => {
    const renamer = await connect()
    const other = await connect()
    const boardId = await createTeamBoard(renamer)
    await joinBoard(renamer, boardId)
    const otherJoin = await joinBoard(other, boardId)
    await renamer.nextMessageOfType('event')

    renamer.send({
      type: 'renameSelf',
      displayName: selfName(otherJoin.snapshot).toUpperCase(),
    })

    expect(await renamer.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'nameTaken',
    })
  })

  test.each([
    ['extra whitespace', 'Sam  Lee'],
    ['a zero-width space', 'Sam\u200B Lee'],
    ['full-width letters', 'Ｓａｍ Ｌｅｅ'],
  ])(
    'a used name that differs only in %s is rejected',
    async (_difference, displayName) => {
      const renamer = await connect()
      const other = await connect()
      const boardId = await createTeamBoard(renamer)
      await joinBoard(renamer, boardId)
      await joinBoard(other, boardId)
      await renamer.nextMessageOfType('event')
      other.send({ type: 'renameSelf', displayName: 'Sam Lee' })
      await renamer.nextMessageOfType('event')

      renamer.send({ type: 'renameSelf', displayName })

      expect(await renamer.nextMessage()).toEqual({
        type: 'rejected',
        reason: 'nameTaken',
      })
    },
  )

  test('a name used by a participant who left is rejected', async () => {
    const renamer = await connect()
    const leaver = await connect()
    const boardId = await createTeamBoard(renamer)
    await joinBoard(renamer, boardId)
    const leaverJoin = await joinBoard(leaver, boardId)
    await renamer.nextMessageOfType('event')
    leaver.close()
    await renamer.nextMessageOfType('event')

    renamer.send({
      type: 'renameSelf',
      displayName: selfName(leaverJoin.snapshot),
    })

    expect(await renamer.nextMessage()).toMatchObject({
      reason: 'nameTaken',
    })
  })

  test('a participant can change the capitalisation of their own name', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)
    const { snapshot } = await joinBoard(client, boardId)

    client.send({
      type: 'renameSelf',
      displayName: selfName(snapshot).toLowerCase(),
    })

    expect(await client.nextMessage()).toMatchObject({
      event: {
        type: 'participantRenamed',
        displayName: selfName(snapshot).toLowerCase(),
      },
    })
  })

  test('a name of 40 characters is accepted', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)
    await joinBoard(client, boardId)

    client.send({ type: 'renameSelf', displayName: 'x'.repeat(40) })

    expect(await client.nextMessage()).toMatchObject({
      event: { type: 'participantRenamed', displayName: 'x'.repeat(40) },
    })
  })

  test.each([
    ['empty', ''],
    ['blank', '   '],
    ['longer than 40 characters', 'x'.repeat(41)],
  ])('a name that is %s is rejected', async (_description, displayName) => {
    const client = await connect()
    const boardId = await createTeamBoard(client)
    await joinBoard(client, boardId)

    client.send({ type: 'renameSelf', displayName })

    expect(await client.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'invalidCommand',
    })
  })

  test('a rename before joining a board is rejected', async () => {
    const client = await connect()

    client.send({ type: 'renameSelf', displayName: 'Yannick' })

    expect(await client.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'notJoined',
    })
  })
})

describe('presence', () => {
  test('a joining participant is announced to the others and listed for itself', async () => {
    const present = await connect()
    const arriving = await connect()
    const boardId = await createTeamBoard(present)
    const first = await joinBoard(present, boardId)

    const second = await joinBoard(arriving, boardId)

    expect(second.snapshot.participants.map((p) => p.id)).toEqual([
      first.snapshot.selfParticipantId,
      second.snapshot.selfParticipantId,
    ])
    expect(await present.nextMessage()).toEqual({
      type: 'event',
      version: second.snapshot.version,
      event: {
        type: 'participantJoined',
        participant: {
          id: second.snapshot.selfParticipantId,
          displayName: selfName(second.snapshot),
        },
      },
    })
  })

  test('a leaving participant is announced and missing from later snapshots', async () => {
    const stays = await connect()
    const leaves = await connect()
    const boardId = await createTeamBoard(stays)
    const staying = await joinBoard(stays, boardId)
    const leaving = await joinBoard(leaves, boardId)
    await stays.nextMessageOfType('event')

    leaves.close()

    expect(await stays.nextMessage()).toMatchObject({
      type: 'event',
      event: {
        type: 'participantLeft',
        participantId: leaving.snapshot.selfParticipantId,
      },
    })
    const latecomer = await joinBoard(await connect(), boardId)
    expect(latecomer.snapshot.participants.map((p) => p.id)).toEqual([
      staying.snapshot.selfParticipantId,
      latecomer.snapshot.selfParticipantId,
    ])
  })

  test('a participant with two tabs stays until the last tab closes', async () => {
    const observer = await connect()
    const firstTab = await connect()
    const secondTab = await connect()
    const boardId = await createTeamBoard(observer)
    await joinBoard(observer, boardId)
    const { newIdentity } = await joinBoard(firstTab, boardId)
    await joinBoard(secondTab, boardId, newIdentity)

    firstTab.close()
    secondTab.close()

    expect(await observer.nextMessage()).toMatchObject({
      event: { type: 'participantJoined' },
    })
    expect(await observer.nextMessage()).toMatchObject({
      event: {
        type: 'participantLeft',
        participantId: newIdentity?.participantId,
      },
    })
    observer.send({ type: 'renameSelf', displayName: 'Observer' })
    expect(await observer.nextMessage()).toMatchObject({
      event: { type: 'participantRenamed' },
    })
  })
})

describe('participant limit', () => {
  test('a new participant on a full board is rejected', async () => {
    const client = await connect()
    const boardId = await createTeamBoard(client)
    await joinAsNewParticipants(client, boardId, limits.participantsPerBoard)

    client.send({ type: 'join', boardId })

    expect(await client.nextMessage()).toEqual({
      type: 'rejected',
      reason: 'limitReached',
    })
  })

  test('a returning participant can join a full board', async () => {
    const owner = await connect()
    const filler = await connect()
    const boardId = await createTeamBoard(owner)
    const { newIdentity } = await joinBoard(owner, boardId)
    await joinAsNewParticipants(
      filler,
      boardId,
      limits.participantsPerBoard - 1,
    )

    const reply = await joinBoard(await connect(), boardId, newIdentity)

    expect(reply.snapshot.selfParticipantId).toBe(newIdentity?.participantId)
  })
})

describe('the participants that a client receives', () => {
  test('each one holds only its ID and display name', async () => {
    const owner = await connect()
    const boardId = await createTeamBoard(owner)
    await joinBoard(owner, boardId)

    const { snapshot } = await joinBoard(await connect(), boardId)

    expect(snapshot.participants).toHaveLength(2)
    for (const participant of snapshot.participants) {
      expect(Object.keys(participant).sort()).toEqual(['displayName', 'id'])
    }
  })
})

describe('participant secrets', () => {
  test('a secret reaches only its owner, once, and no hash is ever sent', async () => {
    const owner = await connect()
    const observer = await connect()
    const boardId = await createTeamBoard(owner)
    const { newIdentity } = await joinBoard(owner, boardId)
    const secret = newIdentity?.participantSecret ?? ''
    await joinBoard(observer, boardId)
    owner.send({ type: 'renameSelf', displayName: 'Yannick' })
    await owner.nextMessageOfType('event')
    await owner.nextMessageOfType('event')
    const latecomer = await connect()
    await joinBoard(latecomer, boardId)

    const received = (client: TestClient) =>
      JSON.stringify(client.allMessages())
    expect(secret).not.toBe('')
    expect(received(owner).split(secret)).toHaveLength(2)
    expect(received(observer)).not.toContain(secret)
    expect(received(latecomer)).not.toContain(secret)
    for (const client of [owner, observer, latecomer]) {
      expect(received(client)).not.toMatch(/hash/i)
    }
  })
})
