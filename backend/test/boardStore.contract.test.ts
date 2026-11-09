import { describe, expect, test } from 'vitest'
import type { BoardState } from '../src/board-logic/boardState.ts'
import type { BoardStore } from '../src/board-store/boardStore.ts'
import { InMemoryBoardStore } from '../src/board-store/inMemoryBoardStore.ts'

const stores: [string, () => BoardStore][] = [
  ['in-memory', () => new InMemoryBoardStore()],
]

function board(version: number, title = 'Retrospective'): BoardState {
  return { id: 'board-1', version, title, columns: [], cards: [] }
}

describe.each(stores)('%s board store', (_name, createStore) => {
  test('a new board loads back after saving', async () => {
    const store = createStore()

    expect(await store.saveBoard(board(1), undefined)).toBe('saved')

    expect(await store.loadBoard('board-1')).toEqual(board(1))
  })

  test('an unknown board loads as undefined', async () => {
    const store = createStore()

    expect(await store.loadBoard('no-such-board')).toBeUndefined()
  })

  test('a save with the stored version replaces the board', async () => {
    const store = createStore()
    await store.saveBoard(board(1), undefined)

    expect(await store.saveBoard(board(2, 'Renamed'), 1)).toBe('saved')

    expect(await store.loadBoard('board-1')).toEqual(board(2, 'Renamed'))
  })

  test('a save with a stale version conflicts and keeps the stored board', async () => {
    const store = createStore()
    await store.saveBoard(board(1), undefined)
    await store.saveBoard(board(2), 1)

    expect(await store.saveBoard(board(2, 'Stale'), 1)).toBe('versionConflict')

    expect(await store.loadBoard('board-1')).toEqual(board(2))
  })

  test('saving a new board over an existing one conflicts', async () => {
    const store = createStore()
    await store.saveBoard(board(1), undefined)

    expect(await store.saveBoard(board(1, 'Other'), undefined)).toBe(
      'versionConflict',
    )
  })

  test('connections are listed per board until deleted', async () => {
    const store = createStore()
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
})
