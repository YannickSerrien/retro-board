import type { BoardState } from '../board-logic/boardState.ts'
import type { BoardStore, Connection, SaveOutcome } from './boardStore.ts'

/** A board store that keeps everything in process memory. Data is lost on restart. */
export class InMemoryBoardStore implements BoardStore {
  private readonly boards = new Map<string, BoardState>()
  private readonly connections = new Map<string, Connection>()

  loadBoard(boardId: string): Promise<BoardState | undefined> {
    return Promise.resolve(this.boards.get(boardId))
  }

  saveBoard(
    board: BoardState,
    expectedVersion: number | undefined,
  ): Promise<SaveOutcome> {
    if (this.boards.get(board.id)?.version !== expectedVersion) {
      return Promise.resolve('versionConflict')
    }
    this.boards.set(board.id, board)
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
}
