import { limits, type Column } from '@retro-board/shared'
import { useState, type FormEvent } from 'react'

interface ColumnControlsProps {
  column: Column
  isFirst: boolean
  isLast: boolean
  locked: boolean
  onEdit: (title: string, description: string) => void
  onMove: (offset: number) => void
  onDelete: () => void
}

/** The facilitator's controls for one column: edit its title and description, move it, delete it. */
export function ColumnControls({
  column,
  isFirst,
  isLast,
  locked,
  onEdit,
  onMove,
  onDelete,
}: ColumnControlsProps) {
  return (
    <div className="column-controls">
      <EditColumnForm
        key={`${column.title}\n${column.description}`}
        column={column}
        locked={locked}
        onEdit={onEdit}
      />
      <div className="column-buttons">
        <button
          type="button"
          disabled={locked || isFirst}
          onClick={() => onMove(-1)}
        >
          Move {column.title} left
        </button>
        <button
          type="button"
          disabled={locked || isLast}
          onClick={() => onMove(1)}
        >
          Move {column.title} right
        </button>
        <button type="button" disabled={locked} onClick={onDelete}>
          Delete {column.title}
        </button>
      </div>
    </div>
  )
}

interface EditColumnFormProps {
  column: Column
  locked: boolean
  onEdit: (title: string, description: string) => void
}

/** Sends a trimmed title and description that differ from the current ones. */
function EditColumnForm({ column, locked, onEdit }: EditColumnFormProps) {
  const [title, setTitle] = useState(column.title)
  const [description, setDescription] = useState(column.description)

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()
    const unchanged =
      trimmedTitle === column.title && trimmedDescription === column.description
    if (!trimmedTitle || unchanged) return
    onEdit(trimmedTitle, trimmedDescription)
  }

  return (
    <form className="edit-column" onSubmit={submit}>
      <input
        aria-label={`Title of ${column.title}`}
        placeholder="Column title"
        disabled={locked}
        maxLength={limits.columnTitle}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <input
        aria-label={`Description of ${column.title}`}
        placeholder="Description (optional)"
        disabled={locked}
        maxLength={limits.columnDescription}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <button type="submit" disabled={locked}>
        Save {column.title}
      </button>
    </form>
  )
}
