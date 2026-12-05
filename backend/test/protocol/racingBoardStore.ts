import type { BoardState } from '../../src/board-logic/boardState.ts'
import type {
  BoardStore,
  Connection,
  SaveOutcome,
} from '../../src/board-store/boardStore.ts'

/**
 * Wraps a store and makes commands race on the version check, as they do against DynamoDB.
 * The in-memory store alone never shows a conflict, because its operations finish before the next command starts.
 */
export class RacingBoardStore implements BoardStore {
  private readonly inner: BoardStore
  private loadsToHold = 0
  private heldLoads: Array<() => void> = []
  private conflictsLeft = 0

  constructor(inner: BoardStore) {
    this.inner = inner
  }

  /** Makes the next `loads` calls to loadBoard read the board, then wait until all of them have read it. */
  holdNextLoads(loads: number): void {
    this.loadsToHold = loads
  }

  /** Makes the next `saves` calls to saveBoard report a version conflict without saving. */
  conflictNextSaves(saves: number): void {
    this.conflictsLeft = saves
  }

  async loadBoard(boardId: string): Promise<BoardState | undefined> {
    const board = await this.inner.loadBoard(boardId)
    if (this.loadsToHold > 0) await this.waitForOtherLoads()
    return board
  }

  saveBoard(
    board: BoardState,
    expectedVersion: number | undefined,
  ): Promise<SaveOutcome> {
    if (this.conflictsLeft > 0) {
      this.conflictsLeft--
      return Promise.resolve('versionConflict')
    }
    return this.inner.saveBoard(board, expectedVersion)
  }

  saveConnection(connection: Connection): Promise<void> {
    return this.inner.saveConnection(connection)
  }

  loadConnection(connectionId: string): Promise<Connection | undefined> {
    return this.inner.loadConnection(connectionId)
  }

  listConnections(boardId: string): Promise<Connection[]> {
    return this.inner.listConnections(boardId)
  }

  deleteConnection(connectionId: string): Promise<void> {
    return this.inner.deleteConnection(connectionId)
  }

  private waitForOtherLoads(): Promise<void> {
    return new Promise((resolve) => {
      this.heldLoads.push(resolve)
      if (this.heldLoads.length < this.loadsToHold) return
      this.loadsToHold = 0
      this.heldLoads.splice(0).forEach((release) => release())
    })
  }
}
