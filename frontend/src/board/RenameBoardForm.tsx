import { limits } from '@retro-board/shared'
import { useState, type FormEvent } from 'react'

interface RenameBoardFormProps {
  currentTitle: string
  locked: boolean
  onRename: (title: string) => void
}

/** Sends a trimmed title that differs from the current one. */
export function RenameBoardForm({
  currentTitle,
  locked,
  onRename,
}: RenameBoardFormProps) {
  const [title, setTitle] = useState(currentTitle)

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || trimmed === currentTitle) return
    onRename(trimmed)
  }

  return (
    <form className="side-form" onSubmit={submit}>
      <input
        aria-label="Board title"
        disabled={locked}
        maxLength={limits.boardTitle}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button type="submit" disabled={locked}>
        Rename board
      </button>
    </form>
  )
}
