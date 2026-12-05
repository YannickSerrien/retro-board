import { limits, type ActionPointFields } from '@retro-board/shared'
import { useId, useState, type FormEvent } from 'react'

interface ActionPointFormProps {
  /** The values the form starts with. A form without them is empty and clears itself after a submit. */
  initial?: ActionPointFields
  submitLabel: string
  disabled: boolean
  /** The names the owner field offers. The field also accepts any other text. */
  ownerSuggestions: string[]
  onSubmit: (fields: ActionPointFields) => void
  onCancel?: () => void
}

/** The description, owner and due date fields of an action point, for adding one and for editing one. */
export function ActionPointForm({
  initial,
  submitLabel,
  disabled,
  ownerSuggestions,
  onSubmit,
  onCancel,
}: ActionPointFormProps) {
  const suggestionsId = useId()
  const [description, setDescription] = useState(initial?.description ?? '')
  const [owner, setOwner] = useState(initial?.owner ?? '')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')

  function submit(event: FormEvent) {
    event.preventDefault()
    const fields = readFields({ description, owner, dueDate })
    if (!fields) return
    onSubmit(fields)
    if (!initial) {
      setDescription('')
      setOwner('')
      setDueDate('')
    }
  }

  return (
    <form className="action-point-form" onSubmit={submit}>
      <input
        aria-label="Action point description"
        maxLength={limits.actionPointDescription}
        disabled={disabled}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <input
        aria-label="Action point owner"
        list={suggestionsId}
        maxLength={limits.actionPointOwner}
        disabled={disabled}
        value={owner}
        onChange={(event) => setOwner(event.target.value)}
      />
      <datalist id={suggestionsId}>
        {ownerSuggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <input
        type="date"
        aria-label="Action point due date"
        disabled={disabled}
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
      />
      <button type="submit" disabled={disabled}>
        {submitLabel}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </form>
  )
}

/** Returns the trimmed fields, with an empty owner or due date left out. Returns undefined while the description is empty. */
function readFields(input: {
  description: string
  owner: string
  dueDate: string
}): ActionPointFields | undefined {
  const description = input.description.trim()
  if (!description) return undefined

  const owner = input.owner.trim()
  return {
    description,
    ...(owner && { owner }),
    ...(input.dueDate && { dueDate: input.dueDate }),
  }
}
