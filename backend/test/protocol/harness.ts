import {
  teamTemplate,
  type ParticipantIdentity,
  type Snapshot,
  type SnapshotMessage,
} from '@retro-board/shared'
import { afterEach, beforeEach } from 'vitest'
import type { BoardStore } from '../../src/board-store/boardStore.ts'
import { InMemoryBoardStore } from '../../src/board-store/inMemoryBoardStore.ts'
import {
  startLocalServer,
  type LocalServer,
} from '../../src/local-server/localServer.ts'
import { TestClient } from './testClient.ts'

export interface ProtocolServerOptions {
  /** Wraps the empty in-memory store that each test starts with. */
  wrapStore?: (store: BoardStore) => BoardStore
}

/**
 * Starts a local server with an empty in-memory store before each test of the calling file.
 * After each test it closes the server and every client that connect() opened.
 */
export function useProtocolServer({
  wrapStore = (store) => store,
}: ProtocolServerOptions = {}): { connect: () => Promise<TestClient> } {
  let server: LocalServer
  const clients: TestClient[] = []

  beforeEach(async () => {
    server = await startLocalServer({
      port: 0,
      store: wrapStore(new InMemoryBoardStore()),
    })
  })

  afterEach(async () => {
    clients.splice(0).forEach((client) => client.close())
    await server.close()
  })

  return {
    async connect() {
      const client = await TestClient.connect(server.url)
      clients.push(client)
      return client
    },
  }
}

/** Creates a board from the team template and returns its ID. */
export async function createTeamBoard(client: TestClient): Promise<string> {
  return (await createTeamBoardWithToken(client)).boardId
}

/** Creates a board from the team template and returns its ID with the facilitator token. Pass anonymous to override the template's default. */
export async function createTeamBoardWithToken(
  client: TestClient,
  { anonymous }: { anonymous?: boolean } = {},
): Promise<{ boardId: string; facilitatorToken: string }> {
  client.send({ type: 'createBoard', templateId: teamTemplate.id, anonymous })
  const { boardId, facilitatorToken } =
    await client.nextMessageOfType('boardCreated')
  return { boardId, facilitatorToken }
}

/** Joins a board with a facilitator token, as a browser that opened the facilitator link does. */
export async function joinAsFacilitator(
  client: TestClient,
  boardId: string,
  facilitatorToken: string,
  identity?: ParticipantIdentity,
): Promise<SnapshotMessage> {
  client.send({ type: 'join', boardId, identity, facilitatorToken })
  return client.nextMessageOfType('snapshot')
}

/** Joins a board, optionally presenting a participant identity, and returns the whole join reply. */
export function joinBoard(
  client: TestClient,
  boardId: string,
  identity?: ParticipantIdentity,
): Promise<SnapshotMessage> {
  client.send({ type: 'join', boardId, identity })
  return client.nextMessageOfType('snapshot')
}

/** Reads messages until a snapshot arrives and returns it. The events that came before it are dropped. */
export async function skipToSnapshot(
  client: TestClient,
): Promise<SnapshotMessage> {
  for (;;) {
    const message = await client.nextMessage()
    if (message.type === 'snapshot') return message
  }
}

export async function join(
  client: TestClient,
  boardId: string,
): Promise<Snapshot> {
  return (await joinBoard(client, boardId)).snapshot
}

export function columnId(snapshot: Snapshot, title: string): string {
  const column = snapshot.columns.find((column) => column.title === title)
  if (!column) throw new Error(`the board has no column titled ${title}`)
  return column.id
}

/** The display name of the participant who receives the snapshot. */
export function selfName(snapshot: Snapshot): string {
  const self = snapshot.participants.find(
    (participant) => participant.id === snapshot.selfParticipantId,
  )
  if (!self) throw new Error('the snapshot does not list its own participant')
  return self.displayName
}

/** A team board with a facilitator and a participant on it. */
export interface Meeting {
  boardId: string
  facilitator: TestClient
  participant: TestClient
  /** The board as the participant first saw it. */
  snapshot: Snapshot
  good: string
}

/** Opens a board with a facilitator and a participant who have both joined and read every message so far. */
export async function openMeeting(
  connect: () => Promise<TestClient>,
  options: { anonymous?: boolean } = {},
): Promise<Meeting> {
  const facilitator = await connect()
  const participant = await connect()
  const { boardId, facilitatorToken } = await createTeamBoardWithToken(
    facilitator,
    options,
  )
  await joinAsFacilitator(facilitator, boardId, facilitatorToken)
  const snapshot = await join(participant, boardId)
  await facilitator.nextMessageOfType('event')
  return {
    boardId,
    facilitator,
    participant,
    snapshot,
    good: columnId(snapshot, 'Good'),
  }
}
