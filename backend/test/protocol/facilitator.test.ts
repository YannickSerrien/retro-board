import { createHash } from 'node:crypto'
import { describe, expect, test } from 'vitest'
import type { TestClient } from './testClient.ts'
import {
  createTeamBoardWithToken,
  join,
  joinAsFacilitator,
  joinBoard,
  useProtocolServer,
} from './harness.ts'

const { connect } = useProtocolServer()

describe('the facilitator link', () => {
  test('a client that joins with the token is a facilitator', async () => {
    const creator = await connect()
    const { boardId, facilitatorToken } =
      await createTeamBoardWithToken(creator)

    const { snapshot } = await joinAsFacilitator(
      creator,
      boardId,
      facilitatorToken,
    )

    expect(snapshot.isFacilitator).toBe(true)
  })

  test('a second client with the token is a facilitator too', async () => {
    const creator = await connect()
    const otherLaptop = await connect()
    const { boardId, facilitatorToken } =
      await createTeamBoardWithToken(creator)
    await joinAsFacilitator(creator, boardId, facilitatorToken)

    const { snapshot } = await joinAsFacilitator(
      otherLaptop,
      boardId,
      facilitatorToken,
    )

    expect(snapshot.isFacilitator).toBe(true)
  })

  test('a client without the token is not a facilitator', async () => {
    const creator = await connect()
    const participant = await connect()
    const { boardId, facilitatorToken } =
      await createTeamBoardWithToken(creator)
    await joinAsFacilitator(creator, boardId, facilitatorToken)

    const snapshot = await join(participant, boardId)

    expect(snapshot.isFacilitator).toBe(false)
  })

  test('a client with a wrong token is not a facilitator', async () => {
    const creator = await connect()
    const impostor = await connect()
    const { boardId } = await createTeamBoardWithToken(creator)

    const { snapshot } = await joinAsFacilitator(
      impostor,
      boardId,
      'wrong-token',
    )

    expect(snapshot.isFacilitator).toBe(false)
  })

  test('a returning participant becomes a facilitator by joining with the token', async () => {
    const creator = await connect()
    const browser = await connect()
    const { boardId, facilitatorToken } =
      await createTeamBoardWithToken(creator)
    const { newIdentity } = await joinBoard(browser, boardId)

    const reply = await joinAsFacilitator(
      browser,
      boardId,
      facilitatorToken,
      newIdentity,
    )

    expect(reply.newIdentity).toBeUndefined()
    expect(reply.snapshot.isFacilitator).toBe(true)
  })
})

describe('the facilitator token', () => {
  test('reaches only the creator, once, and its hash reaches nobody', async () => {
    const creator = await connect()
    const coFacilitator = await connect()
    const participant = await connect()
    const { boardId, facilitatorToken } =
      await createTeamBoardWithToken(creator)
    await joinAsFacilitator(creator, boardId, facilitatorToken)
    await joinAsFacilitator(coFacilitator, boardId, facilitatorToken)
    await join(participant, boardId)
    creator.send({ type: 'lockBoard' })
    await creator.nextMessageOfType('event')
    await creator.nextMessageOfType('event')
    await creator.nextMessageOfType('event')
    await join(await connect(), boardId)

    const received = (client: TestClient) =>
      JSON.stringify(client.allMessages())
    expect(received(creator).split(facilitatorToken)).toHaveLength(2)
    for (const client of [coFacilitator, participant]) {
      expect(received(client)).not.toContain(facilitatorToken)
    }
    for (const client of [creator, coFacilitator, participant]) {
      expect(received(client)).not.toContain(
        sha256(facilitatorToken, 'base64url'),
      )
      expect(received(client)).not.toContain(sha256(facilitatorToken, 'hex'))
      expect(received(client)).not.toMatch(/hash/i)
    }
  })
})

/** Returns the SHA-256 digest of the value, to look for a stored hash in messages. */
function sha256(value: string, encoding: 'base64url' | 'hex'): string {
  return createHash('sha256').update(value).digest(encoding)
}
