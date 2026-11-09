import type { Card, Column } from '@retro-board/shared'
import { useId, useState, type FormEvent } from 'react'

interface ColumnViewProps {
  column: Column
  cards: Card[]
  onPublish: (text: string) => void
}

export function ColumnView({ column, cards, onPublish }: ColumnViewProps) {
  const headingId = useId()

  return (
    <section className="column" aria-labelledby={headingId}>
      <h2 id={headingId}>{column.title}</h2>
      <ul className="cards">
        {cards.map((card) => (
          <li key={card.id} className="card">
            {card.text}
          </li>
        ))}
      </ul>
      <AddCardForm columnTitle={column.title} onPublish={onPublish} />
    </section>
  )
}

interface AddCardFormProps {
  columnTitle: string
  onPublish: (text: string) => void
}

function AddCardForm({ columnTitle, onPublish }: AddCardFormProps) {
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
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit">Add card</button>
    </form>
  )
}
