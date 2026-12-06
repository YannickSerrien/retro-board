import {
  useEffect,
  useRef,
  useState,
  type ElementType,
  type KeyboardEvent,
} from 'react'
import { getTextToSave } from './editedText.ts'

interface EditableTextProps {
  /** The element that shows the text. The edit field takes its place while editing. */
  as: 'h1' | 'h2' | 'p'
  value: string
  /** Accessible name of the edit field. */
  editLabel: string
  /** Visible hint of the edit field. */
  placeholder: string
  /** Shown instead of an empty value, to the viewer who can edit. */
  emptyHint?: string
  maxLength: number
  /** True when an empty text is refused and the old text stays. */
  required: boolean
  /** True for the viewer who may change the text now. Others see plain text and no hint. */
  editable: boolean
  className?: string
  /** Called with the trimmed text, only when it differs from `value`. */
  onSave: (text: string) => void
}

/**
 * Shows a text that an editable viewer changes in place. A double click, a click on the pencil button, or Enter or F2 on the focused text, opens a field.
 * Enter or leaving the field saves. Escape cancels. A viewer who cannot edit sees the element and nothing else.
 */
export function EditableText({
  as,
  value,
  editLabel,
  placeholder,
  emptyHint,
  maxLength,
  required,
  editable,
  className,
  onSave,
}: EditableTextProps) {
  const Display: ElementType = as
  const [editing, setEditing] = useState(false)
  const [typed, setTyped] = useState(value)
  const displayRef = useRef<HTMLHeadingElement & HTMLParagraphElement>(null)
  const finishedRef = useRef(false)
  const returnFocusRef = useRef(false)

  if (editing && !editable) setEditing(false)

  useEffect(() => {
    if (editing || !returnFocusRef.current) return
    returnFocusRef.current = false
    displayRef.current?.focus()
  }, [editing])

  function startEditing() {
    finishedRef.current = false
    setTyped(value)
    setEditing(true)
  }

  /** Ends the edit once. The blur that follows a key press must not end it again. */
  function finishEditing(save: boolean, returnFocus: boolean) {
    if (finishedRef.current) return
    finishedRef.current = true
    returnFocusRef.current = returnFocus
    setEditing(false)
    const text = save ? getTextToSave(value, typed, { required }) : null
    if (text !== null) onSave(text)
  }

  function handleDisplayKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== 'F2') return
    event.preventDefault()
    startEditing()
  }

  function handleFieldKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter') {
      event.preventDefault()
      finishEditing(true, true)
    }
    if (event.key === 'Escape') finishEditing(false, true)
  }

  if (!editable && value === '') return null

  const wrapperClass = ['editable', `editable-${as}`, className]
    .filter(Boolean)
    .join(' ')

  if (editing) {
    return (
      <div className={wrapperClass}>
        <input
          className="editable-input"
          aria-label={editLabel}
          placeholder={placeholder}
          maxLength={maxLength}
          value={typed}
          autoFocus
          onFocus={(event) => event.target.select()}
          onChange={(event) => setTyped(event.target.value)}
          onKeyDown={handleFieldKeyDown}
          onBlur={() => finishEditing(true, false)}
        />
      </div>
    )
  }

  if (!editable) return <Display className={className}>{value}</Display>

  return (
    <div className={wrapperClass}>
      <Display
        ref={displayRef}
        className={
          value === '' ? 'editable-text editable-empty' : 'editable-text'
        }
        tabIndex={0}
        onDoubleClick={startEditing}
        onKeyDown={handleDisplayKeyDown}
      >
        {value === '' ? emptyHint : value}
      </Display>
      <button
        type="button"
        className="icon-button editable-pencil"
        aria-label={buildEditButtonLabel(editLabel)}
        title={buildEditButtonLabel(editLabel)}
        onClick={startEditing}
      >
        <PencilIcon />
      </button>
    </div>
  )
}

/** Puts "Edit" before the name of the edit field, so that "Title of Good" becomes "Edit title of Good". */
function buildEditButtonLabel(editLabel: string): string {
  return `Edit ${editLabel.charAt(0).toLowerCase()}${editLabel.slice(1)}`
}

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M11 2l3 3-8.5 8.5L2 14l.5-3.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}
