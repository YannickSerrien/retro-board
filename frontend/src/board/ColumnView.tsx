import type { Card, Column } from '@retro-board/shared'
import { useId, type ReactNode } from 'react'
import { DraftSection } from './DraftSection.tsx'
import { replaceEmojiShortcodes } from './emojiShortcodes.ts'

interface ColumnViewProps {
  boardId: string
  column: Column
  cards: Card[]
  locked: boolean
  onPublish: (texts: string[]) => void
  /** Shown under the title. Only the facilitator gets them. */
  facilitatorControls?: ReactNode
}

export function ColumnView({
  boardId,
  column,
  cards,
  locked,
  onPublish,
  facilitatorControls,
}: ColumnViewProps) {
  const headingId = useId()

  return (
    <section className="column" aria-labelledby={headingId}>
      <h2 id={headingId}>{column.title}</h2>
      {column.description && (
        <p className="column-description">{column.description}</p>
      )}
      {facilitatorControls}
      <ul className="cards">
        {cards.map((card) => (
          <li
            key={card.id}
            className="card"
            style={{ background: card.colour }}
          >
            {replaceEmojiShortcodes(card.text)}
          </li>
        ))}
      </ul>
      <DraftSection
        boardId={boardId}
        columnId={column.id}
        columnTitle={column.title}
        publishDisabled={locked}
        onPublish={onPublish}
      />
    </section>
  )
}
