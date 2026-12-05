import { describe, expect, test } from 'vitest'
import type { BoardState } from '../src/board-logic/boardState.ts'
import type { BoardStore } from '../src/board-store/boardStore.ts'

const day = 24 * 60 * 60 * 1000

/** A clock that starts at the real time and moves forward by hand. The start must be real, because DynamoDB Local deletes items whose TTL has passed in real time. */
class TestClock {
  private time = Date.now()

  now = (): number => this.time

  advance(milliseconds: number): void {
    this.time += milliseconds
  }
}

function board(version: number, title = 'Retrospective'): BoardState {
  return {
    id: 'board-1',
    version,
    facilitatorTokenHash: 'token-hash',
    title,
    anonymous: true,
    locked: false,
    timer: { durationMs: 300_000 },
    columns: [],
    cards: [],
    actionPoints: [],
    participants: [],
  }
}

/** Runs the board store contract against a store. The factory receives the clock the store must use for expiry. */
export function describeBoardStoreContract(
  name: string,
  createStore: (now: () => number) => BoardStore | Promise<BoardStore>,
): void {
  describe(`${name} board store`, () => {
    async function setup(): Promise<{ store: BoardStore; clock: TestClock }> {
      const clock = new TestClock()
      return { store: await createStore(clock.now), clock }
    }

    test('a new board loads back after saving', async () => {
      const { store } = await setup()

      expect(await store.saveBoard(board(1), undefined)).toBe('saved')

      expect(await store.loadBoard('board-1')).toEqual(board(1))
    })

    test('an unknown board loads as undefined', async () => {
      const { store } = await setup()

      expect(await store.loadBoard('no-such-board')).toBeUndefined()
    })

    test('a save with the stored version replaces the board', async () => {
      const { store } = await setup()
      await store.saveBoard(board(1), undefined)

      expect(await store.saveBoard(board(2, 'Renamed'), 1)).toBe('saved')

      expect(await store.loadBoard('board-1')).toEqual(board(2, 'Renamed'))
    })

    test('a save with a stale version conflicts and keeps the stored board', async () => {
      const { store } = await setup()
      await store.saveBoard(board(1), undefined)
      await store.saveBoard(board(2), 1)

      expect(await store.saveBoard(board(2, 'Stale'), 1)).toBe(
        'versionConflict',
      )

      expect(await store.loadBoard('board-1')).toEqual(board(2))
    })

    test('saving a new board over an existing one conflicts', async () => {
      const { store } = await setup()
      await store.saveBoard(board(1), undefined)

      expect(await store.saveBoard(board(1, 'Other'), undefined)).toBe(
        'versionConflict',
      )
    })

    test('connections are listed per board until deleted', async () => {
      const { store } = await setup()
      const first = {
        connectionId: 'c1',
        boardId: 'board-1',
        participantId: 'p1',
      }
      const second = {
        connectionId: 'c2',
        boardId: 'board-1',
        participantId: 'p2',
      }
      const elsewhere = {
        connectionId: 'c3',
        boardId: 'board-2',
        participantId: 'p3',
      }
      await store.saveConnection(first)
      await store.saveConnection(second)
      await store.saveConnection(elsewhere)

      await store.deleteConnection('c1')

      expect(await store.listConnections('board-1')).toEqual([second])
      expect(await store.loadConnection('c1')).toBeUndefined()
      expect(await store.loadConnection('c3')).toEqual(elsewhere)
    })

    test('a board loads 29 days after its last save', async () => {
      const { store, clock } = await setup()
      await store.saveBoard(board(1), undefined)

      clock.advance(29 * day)

      expect(await store.loadBoard('board-1')).toEqual(board(1))
    })

    test('a board is missing 31 days after its last save', async () => {
      const { store, clock } = await setup()
      await store.saveBoard(board(1), undefined)

      clock.advance(31 * day)

      expect(await store.loadBoard('board-1')).toBeUndefined()
    })

    test('every save extends the expiry by 30 days', async () => {
      const { store, clock } = await setup()
      await store.saveBoard(board(1), undefined)
      clock.advance(20 * day)
      await store.saveBoard(board(2), 1)
      clock.advance(20 * day)

      expect(await store.loadBoard('board-1')).toEqual(board(2))
    })

    test('an expired board cannot be saved with its old version', async () => {
      const { store, clock } = await setup()
      await store.saveBoard(board(1), undefined)
      clock.advance(31 * day)

      expect(await store.saveBoard(board(2), 1)).toBe('versionConflict')
    })

    test('a new board can reuse the ID of an expired board', async () => {
      const { store, clock } = await setup()
      await store.saveBoard(board(1), undefined)
      clock.advance(31 * day)

      expect(await store.saveBoard(board(1, 'Fresh'), undefined)).toBe('saved')
      expect(await store.loadBoard('board-1')).toEqual(board(1, 'Fresh'))
    })
  })
}
