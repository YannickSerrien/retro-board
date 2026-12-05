import type { Card, Column } from '@retro-board/shared'
import { useId, useState, type FormEvent, type ReactNode } from 'react'

interface ColumnViewProps {
  column: Column
  cards: Card[]
  locked: boolean
  onPublish: (text: string) => void
  /** Shown under the title. Only the facilitator gets them. */
  facilitatorControls?: ReactNode
}

export function ColumnView({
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
          <li key={card.id} className="card">
            {card.text}
          </li>
        ))}
      </ul>
      <AddCardForm
        columnTitle={column.title}
        disabled={locked}
        onPublish={onPublish}
      />
    </section>
  )
}

interface AddCardFormProps {
  columnTitle: string
  disabled: boolean
  onPublish: (text: string) => void
}

function AddCardForm({ columnTitle, disabled, onPublish }: AddCardFormProps) {
  const [text, setText] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    onPublish(trimmed)
    setText('')
  }

  return (
    <form className="add-card" onSubmit={submit}>
      <input
        aria-label={`New card in ${columnTitle}`}
        disabled={disabled}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit" disabled={disabled}>
        Add card
      </button>
    </form>
  )
}
