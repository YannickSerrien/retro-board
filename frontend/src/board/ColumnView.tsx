import { limits, type Card, type Column } from '@retro-board/shared'
import type { ReactNode } from 'react'
import { CardView, type CardActions } from './CardView.tsx'
import { DraftSection } from './DraftSection.tsx'
import { EditableText } from './EditableText.tsx'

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
  onEditTitle: (title: string) => void
  onEditDescription: (description: string) => void
  /** Shown under the description. Only the facilitator gets them. */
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
  onEditTitle,
  onEditDescription,
  facilitatorControls,
}: ColumnViewProps) {
  const editable = isFacilitator && !locked

  return (
    <section className="column" aria-label={column.title}>
      <div className="column-tab">
        <EditableText
          as="h2"
          value={column.title}
          editLabel={`Title of ${column.title}`}
          placeholder="Column title"
          maxLength={limits.columnTitle}
          required
          editable={editable}
          onSave={onEditTitle}
        />
        <span className="column-count">{cards.length}</span>
      </div>
      <EditableText
        as="p"
        className="column-description"
        value={column.description}
        editLabel={`Description of ${column.title}`}
        placeholder="Description (optional)"
        emptyHint="Add a description"
        maxLength={limits.columnDescription}
        required={false}
        editable={editable}
        onSave={onEditDescription}
      />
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
