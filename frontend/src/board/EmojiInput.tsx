import { limits } from '@retro-board/shared'
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent,
  type SyntheticEvent,
} from 'react'
import {
  findShortcodePrefix,
  getNextActiveIndex,
  insertShortcode,
  listEmojiSuggestions,
  type EmojiSuggestion,
} from './emojiShortcodes.ts'

type EmojiInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string
  onChange: (value: string) => void
}

/** The index of the highlighted suggestion, or -1 while none is highlighted. */
const noneActive = -1

/**
 * A text input that lists emoji while a shortcode is being typed, for example `:smi`.
 * The list narrows with each letter. Arrow keys highlight an entry, Enter or a click picks it and Escape closes the list.
 * Enter without a highlighted entry reaches the form as usual. Focus stays in the input.
 * A pick never makes the text longer than the card text limit, because the pick does not pass through the maxLength of the input.
 * Pass the other props of an input as usual, including aria-label.
 */
export function EmojiInput({
  value,
  onChange,
  ...inputProps
}: EmojiInputProps) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const cursorAfterPick = useRef<number | null>(null)
  const [cursor, setCursor] = useState(value.length)
  const [activeIndex, setActiveIndex] = useState(noneActive)
  const [dismissed, setDismissed] = useState(false)

  const prefix = findShortcodePrefix(value.slice(0, cursor))
  const suggestions =
    prefix === undefined || dismissed ? [] : listEmojiSuggestions(prefix)
  const open = suggestions.length > 0
  const activeId = activeIndex >= 0 ? optionId(listId, activeIndex) : undefined

  // Moves the cursor behind a picked shortcode once React has written the new text to the input.
  useLayoutEffect(() => {
    if (cursorAfterPick.current === null) return
    inputRef.current?.setSelectionRange(
      cursorAfterPick.current,
      cursorAfterPick.current,
    )
    cursorAfterPick.current = null
  })

  /** Removes the highlight from the list, so that Enter submits the form again. */
  function resetHighlight() {
    setActiveIndex(noneActive)
  }

  /** Passes the typed text on, remembers where the cursor is and reopens a list that Escape closed. */
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setCursor(event.target.selectionStart ?? event.target.value.length)
    resetHighlight()
    setDismissed(false)
    onChange(event.target.value)
  }

  /** Follows the cursor when it moves without a change of the text. A moved cursor also removes the highlight. */
  function syncCursorAndResetHighlight(
    event: SyntheticEvent<HTMLInputElement>,
  ) {
    const { selectionStart, value: current } = event.currentTarget
    const next = selectionStart ?? current.length
    if (next === cursor) return
    setCursor(next)
    resetHighlight()
  }

  /** Replaces the typed prefix with the suggestion. A pick that would pass the card text limit leaves the text as it is and closes the list. */
  function pick(suggestion: EmojiSuggestion) {
    const next = insertShortcode(
      { text: value, cursor },
      suggestion.shortcode,
      limits.cardText,
    )
    resetHighlight()
    if (!next) {
      setDismissed(true)
      return
    }
    cursorAfterPick.current = next.cursor
    setCursor(next.cursor)
    onChange(next.text)
  }

  /** Lets the arrow keys, Enter and Escape drive the open list. Keys that confirm a composition are left to the input. */
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || event.nativeEvent.isComposing) return
    const active = suggestions[activeIndex]
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 'down' : 'up'
      setActiveIndex(
        getNextActiveIndex(activeIndex, suggestions.length, direction),
      )
    } else if (event.key === 'Enter' && active) {
      event.preventDefault()
      pick(active)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setDismissed(true)
      resetHighlight()
    }
  }

  return (
    <div className="emoji-input">
      <input
        {...inputProps}
        ref={inputRef}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? activeId : undefined}
        value={value}
        onChange={handleChange}
        onSelect={syncCursorAndResetHighlight}
        onKeyDown={handleKeyDown}
      />
      {open && (
        <ul
          id={listId}
          className="emoji-suggestions"
          role="listbox"
          aria-label="Emoji suggestions"
        >
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.shortcode}
              id={optionId(listId, index)}
              role="option"
              aria-selected={index === activeIndex}
              // Keeps focus in the input, so that the click does not close the list before it picks.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(suggestion)}
            >
              {suggestion.emoji} :{suggestion.shortcode}:
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Returns the element ID of the option at the index, which aria-activedescendant points at. */
function optionId(listId: string, index: number): string {
  return `${listId}-option-${index}`
}
