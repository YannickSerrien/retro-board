import {
  cardColours,
  limits,
  type Card,
  type CardColour,
} from '@retro-board/shared'
import { useState, type FormEvent } from 'react'
import { getAuthorInitials } from './authorInitials.ts'
import { EmojiInput } from './EmojiInput.tsx'
import { replaceEmojiShortcodes } from './emojiShortcodes.ts'

/** What a participant may do to a card. Each callback receives the ID of the card. */
export interface CardActions {
  onEdit: (cardId: string, text: string) => void
  onRecolour: (cardId: string, colour: CardColour) => void
  onDelete: (cardId: string) => void
}

interface CardViewProps {
  card: Card
  /** True while the card plays its arrival motion. */
  arriving: boolean
  locked: boolean
  /** True when the viewer is a facilitator, who may delete any card. */
  isFacilitator: boolean
  actions: CardActions
}

/**
 * Gives the text of the chip in the corner of a card.
 * "You" for an own card, the initials of the author for a card of another author whose name the board shows, otherwise an empty string.
 */
function getChipText(card: Card): string {
  if (card.own) return 'You'
  return getAuthorInitials(card.authorName ?? '')
}

/** One card with a chip for its author, and the full author name if the board shows it. The author gets Edit and Delete, a facilitator gets Delete. */
export function CardView({
  card,
  arriving,
  locked,
  isFacilitator,
  actions,
}: CardViewProps) {
  const [editing, setEditing] = useState(false)
  const chipText = getChipText(card)
  const hasButtons = card.own || isFacilitator

  return (
    <li
      className={arriving ? 'card card-arriving' : 'card'}
      style={{ backgroundColor: card.colour }}
    >
      {editing ? (
        <EditCardForm
          card={card}
          onSave={(text) => {
            if (text !== card.text) actions.onEdit(card.id, text)
            setEditing(false)
          }}
          onRecolour={(colour) => actions.onRecolour(card.id, colour)}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <span className="card-text">{replaceEmojiShortcodes(card.text)}</span>
          {(hasButtons || chipText) && (
            <div className="card-footer">
              {hasButtons && (
                <div className="card-buttons">
                  {card.own && (
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => setEditing(true)}
                    >
                      Edit card
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => actions.onDelete(card.id)}
                  >
                    Delete card
                  </button>
                </div>
              )}
              <div className="card-byline">
                {card.authorName && (
                  <span className="card-author">{card.authorName}</span>
                )}
                {/* Initials repeat the full name. "You" has no other text on an anonymous board. */}
                {chipText && (
                  <span
                    className="card-chip"
                    aria-hidden={card.own ? undefined : true}
                  >
                    {chipText}
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </li>
  )
}

interface EditCardFormProps {
  card: Card
  onSave: (text: string) => void
  onRecolour: (colour: CardColour) => void
  onCancel: () => void
}

/** Edits the text of an own card, and offers the palette colours. */
function EditCardForm({
  card,
  onSave,
  onRecolour,
  onCancel,
}: EditCardFormProps) {
  const [text, setText] = useState(card.text)

  /** Saves the trimmed text. An empty text keeps the form open. */
  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmed = text.trim()
    if (trimmed) onSave(trimmed)
  }

  return (
    <form className="edit-card" onSubmit={submit}>
      <EmojiInput
        aria-label="Card text"
        maxLength={limits.cardText}
        value={text}
        onChange={setText}
      />
      <div className="card-colours" role="group" aria-label="Card colour">
        {cardColours.map((colour) => (
          <button
            key={colour}
            type="button"
            className="card-colour"
            style={{ backgroundColor: colour }}
            aria-label={`Colour ${colour}`}
            aria-pressed={colour === card.colour}
            onClick={() => onRecolour(colour)}
          />
        ))}
      </div>
      <div className="edit-card-buttons">
        <button type="submit">Save card</button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
