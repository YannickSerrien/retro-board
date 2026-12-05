import type { Card, Column } from '@retro-board/shared'
import { useId, type ReactNode } from 'react'
import { CardView, type CardActions } from './CardView.tsx'
import { DraftSection } from './DraftSection.tsx'

interface ColumnViewProps {
  boardId: string
  column: Column
  cards: Card[]
  locked: boolean
  isFacilitator: boolean
  cardActions: CardActions
  onPublish: (texts: string[]) => void
  /** Shown under the title. Only the facilitator gets them. */
  facilitatorControls?: ReactNode
}

export function ColumnView({
  boardId,
  column,
  cards,
  locked,
  isFacilitator,
  cardActions,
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
          <CardView
            key={card.id}
            card={card}
            locked={locked}
            isFacilitator={isFacilitator}
            actions={cardActions}
          />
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
