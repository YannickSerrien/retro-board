import { limits } from '@retro-board/shared'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { getTextToSave } from './editedText.ts'

interface AddColumnFormProps {
  locked: boolean
  onAdd: (title: string) => void
}

/** A lane at the end of the columns. The "+" button opens a field for the title. Enter adds the column. Escape or leaving the field closes it. */
export function AddColumnForm({ locked, onAdd }: AddColumnFormProps) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const buttonRef = useRef<HTMLButtonElement>(null)
  const closedRef = useRef(true)
  const closedByKeyRef = useRef(false)

  if (open && locked) setOpen(false)

  useEffect(() => {
    if (open || !closedByKeyRef.current) return
    closedByKeyRef.current = false
    buttonRef.current?.focus()
  }, [open])

  function openField() {
    closedRef.current = false
    setTitle('')
    setOpen(true)
  }

  /** Closes the field once. The blur that follows a key press must not close it again. */
  function closeField(returnFocus: boolean) {
    if (closedRef.current) return
    closedRef.current = true
    closedByKeyRef.current = returnFocus
    setOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') closeField(true)
    if (event.key !== 'Enter') return
    event.preventDefault()
    const text = getTextToSave('', title, { required: true })
    if (text === null) return
    onAdd(text)
    closeField(true)
  }

  if (!open) {
    return (
      <div className="add-column">
        <button
          ref={buttonRef}
          type="button"
          className="add-column-button"
          aria-label="Add column"
          title="Add column"
          disabled={locked}
          onClick={openField}
        >
          +
        </button>
      </div>
    )
  }

  return (
    <div className="add-column add-column-open">
      <input
        aria-label="New column title"
        placeholder="Column title"
        maxLength={limits.columnTitle}
        value={title}
        autoFocus
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => closeField(false)}
      />
    </div>
  )
}
