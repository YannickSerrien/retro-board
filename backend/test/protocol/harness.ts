import { teamTemplate, type Snapshot } from '@retro-board/shared'
import { afterEach, beforeEach } from 'vitest'
import { InMemoryBoardStore } from '../../src/board-store/inMemoryBoardStore.ts'
import {
  startLocalServer,
  type LocalServer,
} from '../../src/local-server/localServer.ts'
import { TestClient } from './testClient.ts'

/**
 * Starts a local server with an empty in-memory store before each test of the calling file.
 * After each test it closes the server and every client that connect() opened.
 */
export function useProtocolServer(): { connect: () => Promise<TestClient> } {
  let server: LocalServer
  const clients: TestClient[] = []

  beforeEach(async () => {
    server = await startLocalServer({
      port: 0,
      store: new InMemoryBoardStore(),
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
  client.send({ type: 'createBoard', templateId: teamTemplate.id })
  const created = await client.nextMessageOfType('boardCreated')
  return created.boardId
}

export async function join(
  client: TestClient,
  boardId: string,
): Promise<Snapshot> {
  client.send({ type: 'join', boardId })
  const joined = await client.nextMessageOfType('snapshot')
  return joined.snapshot
}

export function columnId(snapshot: Snapshot, title: string): string {
  const column = snapshot.columns.find((column) => column.title === title)
  if (!column) throw new Error(`the board has no column titled ${title}`)
  return column.id
}
