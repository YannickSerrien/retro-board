import { limits } from '@retro-board/shared'
import { useState, type FormEvent } from 'react'

interface AddColumnFormProps {
  locked: boolean
  onAdd: (title: string, description: string) => void
}

/** Sends a new column with a trimmed title and description, and clears the fields. */
export function AddColumnForm({ locked, onAdd }: AddColumnFormProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) return
    onAdd(trimmedTitle, description.trim())
    setTitle('')
    setDescription('')
  }

  return (
    <form className="side-form" onSubmit={submit}>
      <input
        aria-label="New column title"
        disabled={locked}
        maxLength={limits.columnTitle}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <input
        aria-label="New column description"
        disabled={locked}
        maxLength={limits.columnDescription}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <button type="submit" disabled={locked}>
        Add column
      </button>
    </form>
  )
}
