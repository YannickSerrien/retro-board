import type { Card, Column } from '@retro-board/shared'
import { useId, type ReactNode } from 'react'
import { CardView, type CardActions } from './CardView.tsx'
import { DraftSection } from './DraftSection.tsx'

interface ColumnViewProps {
  boardId: string
  column: Column
  cards: Card[]
  /** IDs of the cards that get the arrival motion. */
  arrivedCardIds: ReadonlySet<string>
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
  arrivedCardIds,
  locked,
  isFacilitator,
  cardActions,
  onPublish,
  facilitatorControls,
}: ColumnViewProps) {
  const headingId = useId()

  return (
    <section className="column" aria-labelledby={headingId}>
      <div className="column-tab">
        <h2 id={headingId}>{column.title}</h2>
        <span className="column-count">{cards.length}</span>
      </div>
      {column.description && (
        <p className="column-description">{column.description}</p>
      )}
      {facilitatorControls}
      <ul className="cards">
        {cards.map((card) => (
          <CardView
            key={card.id}
            card={card}
            arriving={arrivedCardIds.has(card.id)}
            locked={locked}
            isFacilitator={isFacilitator}
            actions={cardActions}
          />
        ))}
      </ul>
      {cards.length === 0 && (
        <p className="column-empty">Nothing here yet. Add the first card.</p>
      )}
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
