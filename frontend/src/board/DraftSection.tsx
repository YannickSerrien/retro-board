import { limits } from '@retro-board/shared'
import { useId, useState, type FormEvent } from 'react'
import { rejectionMessages } from '../rejectionMessages.ts'
import { readDrafts, saveDrafts } from './draftStorage.ts'
import { EmojiInput } from './EmojiInput.tsx'
import { replaceEmojiShortcodes } from './emojiShortcodes.ts'

interface DraftSectionProps {
  boardId: string
  columnId: string
  columnTitle: string
  /** Publishing is off while the board is locked. Writing drafts stays on, because they are stored only in this browser. */
  publishDisabled: boolean
  onPublish: (texts: string[]) => void
}

/** The private section under a column. Its drafts live in this browser only until they are published. */
export function DraftSection({
  boardId,
  columnId,
  columnTitle,
  publishDisabled,
  onPublish,
}: DraftSectionProps) {
  const hintId = useId()
  const [drafts, setDrafts] = useState(() => readDrafts(boardId, columnId))
  const [text, setText] = useState('')
  const [tooLong, setTooLong] = useState(false)

  /** Shows the drafts and writes them to local storage, so that a reload keeps them. */
  function setAndStoreDrafts(next: string[]) {
    setDrafts(next)
    saveDrafts(boardId, columnId, next)
  }

  /** Adds the typed text to the drafts. A text over the card limit is not added, and the section shows why. */
  function saveDraft(event: FormEvent) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    const overLimit = trimmed.length > limits.cardText
    setTooLong(overLimit)
    if (overLimit) return
    setAndStoreDrafts([...drafts, trimmed])
    setText('')
  }

  /** Sends the draft at the index as a card and removes it from the drafts. */
  function publishDraft(index: number) {
    onPublish(drafts.slice(index, index + 1))
    setAndStoreDrafts(drafts.filter((_, position) => position !== index))
  }

  /** Sends every draft of the column as cards, in order, and removes them from the drafts. */
  function publishAll() {
    onPublish(drafts)
    setAndStoreDrafts([])
  }

  return (
    <div className="drafts">
      <form onSubmit={saveDraft}>
        <EmojiInput
          aria-label={`New draft in ${columnTitle}`}
          aria-describedby={hintId}
          placeholder="Write a draft"
          value={text}
          onChange={setText}
        />
      </form>
      <p id={hintId} className="draft-hint">
        Private until you publish it. Press Enter to save.
      </p>
      {tooLong && (
        <p role="alert" className="banner">
          {rejectionMessages.textTooLong}
        </p>
      )}
      <div role="group" aria-label={`Your drafts in ${columnTitle}`}>
        {drafts.map((draft, index) => (
          <div key={index} className="draft">
            <span>{replaceEmojiShortcodes(draft)}</span>
            <button
              type="button"
              aria-label={`Publish draft: ${draft}`}
              disabled={publishDisabled}
              onClick={() => publishDraft(index)}
            >
              Publish
            </button>
          </div>
        ))}
      </div>
      {drafts.length > 0 && (
        <button type="button" disabled={publishDisabled} onClick={publishAll}>
          Publish all
        </button>
      )}
    </div>
  )
}
