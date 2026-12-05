import { describe, expect, test } from 'vitest'
import { buildMarkdownExport, type Snapshot } from '../src/index.ts'

/** Builds a snapshot of a board without cards or action points, with the fields an export ignores set to fixed values. */
function buildSnapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    boardId: 'board-1',
    version: 1,
    title: 'Sprint 42',
    anonymous: false,
    columns: [
      { id: 'good', title: 'Good', description: '' },
      { id: 'bad', title: 'Bad', description: '' },
    ],
    cards: [],
    actionPoints: [],
    participants: [{ id: 'p1', displayName: 'Alice' }],
    selfParticipantId: 'p1',
    locked: false,
    isFacilitator: true,
    timer: { durationMs: 300_000 },
    serverTime: 0,
    ...overrides,
  }
}

const exportDate = new Date(2026, 11, 5)

describe('buildMarkdownExport', () => {
  test('writes the title, the export date and each column with its cards and their authors', () => {
    const snapshot = buildSnapshot({
      cards: [
        {
          id: 'c1',
          columnId: 'good',
          text: 'Fast reviews',
          colour: '#fff8c5',
          own: true,
          authorName: 'Alice',
        },
        {
          id: 'c2',
          columnId: 'bad',
          text: 'Flaky tests',
          colour: '#ffd6e0',
          own: false,
          authorName: 'Bob',
        },
        {
          id: 'c3',
          columnId: 'good',
          text: 'Small pull requests',
          colour: '#d8f5d0',
          own: false,
          authorName: 'Bob',
        },
      ],
    })

    expect(buildMarkdownExport(snapshot, exportDate)).toBe(`# Sprint 42

Exported on 2026-12-05

## Good

- Fast reviews (Alice)
- Small pull requests (Bob)

## Bad

- Flaky tests (Bob)

## Action points

No action points.
`)
  })

  test('leaves out the author of every card on an anonymous board', () => {
    const snapshot = buildSnapshot({
      anonymous: true,
      cards: [
        {
          id: 'c1',
          columnId: 'good',
          text: 'Fast reviews',
          colour: '#fff8c5',
          own: true,
          authorName: 'Alice',
        },
        {
          id: 'c2',
          columnId: 'good',
          text: 'Small pull requests',
          colour: '#d8f5d0',
          own: false,
        },
      ],
    })

    const markdown = buildMarkdownExport(snapshot, exportDate)

    expect(markdown).toContain('- Fast reviews\n- Small pull requests\n')
    expect(markdown).not.toContain('Alice')
  })

  test('writes a no cards line for a column without cards, and keeps the column order', () => {
    const snapshot = buildSnapshot({
      columns: [
        { id: 'bad', title: 'Bad', description: '' },
        { id: 'good', title: 'Good', description: '' },
      ],
      cards: [
        {
          id: 'c1',
          columnId: 'good',
          text: 'Fast reviews',
          colour: '#fff8c5',
          own: false,
          authorName: 'Alice',
        },
      ],
    })

    expect(buildMarkdownExport(snapshot, exportDate)).toBe(`# Sprint 42

Exported on 2026-12-05

## Bad

No cards.

## Good

- Fast reviews (Alice)

## Action points

No action points.
`)
  })

  test('lists action points in order with the owner and due date that are set', () => {
    const snapshot = buildSnapshot({
      columns: [],
      actionPoints: [
        {
          id: 'a1',
          description: 'Write the runbook',
          owner: 'Sam',
          dueDate: '2026-12-12',
        },
        { id: 'a2', description: 'Fix the flaky tests', owner: 'Bob' },
        { id: 'a3', description: 'Book a room', dueDate: '2026-12-09' },
        { id: 'a4', description: 'Share the notes' },
      ],
    })

    expect(buildMarkdownExport(snapshot, exportDate)).toBe(`# Sprint 42

Exported on 2026-12-05

## Action points

- Write the runbook (owner: Sam, due: 2026-12-12)
- Fix the flaky tests (owner: Bob)
- Book a room (due: 2026-12-09)
- Share the notes
`)
  })
})
