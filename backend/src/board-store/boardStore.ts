import type { BoardState } from '../board-logic/boardState.ts'

/** An open connection that has joined a board. */
export interface Connection {
  connectionId: string
  boardId: string
  participantId: string
}

export type SaveOutcome = 'saved' | 'versionConflict'

/** Loads and saves boards with optimistic concurrency, and tracks which connections are open on which board. */
export interface BoardStore {
  loadBoard(boardId: string): Promise<BoardState | undefined>
  /**
   * Saves the board only when the stored version equals expectedVersion.
   * Pass undefined as expectedVersion to save a board that must not exist yet.
   */
  saveBoard(
    board: BoardState,
    expectedVersion: number | undefined,
  ): Promise<SaveOutcome>
  saveConnection(connection: Connection): Promise<void>
  loadConnection(connectionId: string): Promise<Connection | undefined>
  listConnections(boardId: string): Promise<Connection[]>
  deleteConnection(connectionId: string): Promise<void>
}
