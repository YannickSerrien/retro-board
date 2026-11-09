import type { BoardState } from '../board-logic/boardState.ts'
import { boardLifetimeMs } from './boardLifetime.ts'
import type { BoardStore, Connection, SaveOutcome } from './boardStore.ts'

export interface InMemoryBoardStoreOptions {
  /** Returns the current time in epoch milliseconds. Defaults to the system clock. */
  now?: () => number
}

interface StoredBoard {
  board: BoardState
  expiresAt: number
}

/** A board store that keeps everything in process memory. Data is lost on restart. */
export class InMemoryBoardStore implements BoardStore {
  private readonly boards = new Map<string, StoredBoard>()
  private readonly connections = new Map<string, Connection>()
  private readonly now: () => number

  constructor({ now = Date.now }: InMemoryBoardStoreOptions = {}) {
    this.now = now
  }

  loadBoard(boardId: string): Promise<BoardState | undefined> {
    return Promise.resolve(this.liveBoard(boardId))
  }

  saveBoard(
    board: BoardState,
    expectedVersion: number | undefined,
  ): Promise<SaveOutcome> {
    if (this.liveBoard(board.id)?.version !== expectedVersion) {
      return Promise.resolve('versionConflict')
    }
    this.boards.set(board.id, {
      board,
      expiresAt: this.now() + boardLifetimeMs,
    })
    return Promise.resolve('saved')
  }

  saveConnection(connection: Connection): Promise<void> {
    this.connections.set(connection.connectionId, connection)
    return Promise.resolve()
  }

  loadConnection(connectionId: string): Promise<Connection | undefined> {
    return Promise.resolve(this.connections.get(connectionId))
  }

  listConnections(boardId: string): Promise<Connection[]> {
    return Promise.resolve(
      [...this.connections.values()].filter(
        (connection) => connection.boardId === boardId,
      ),
    )
  }

  deleteConnection(connectionId: string): Promise<void> {
    this.connections.delete(connectionId)
    return Promise.resolve()
  }

  private liveBoard(boardId: string): BoardState | undefined {
    const stored = this.boards.get(boardId)
    return stored && stored.expiresAt > this.now() ? stored.board : undefined
  }
}
