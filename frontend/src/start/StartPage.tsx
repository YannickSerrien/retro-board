import {
  cardColours,
  findTemplate,
  limits,
  teamTemplate,
  templates,
  type Template,
} from '@retro-board/shared'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { saveFacilitatorToken } from '../board/facilitatorTokenStorage.ts'
import { createBoard } from './createBoard.ts'

const sampleNotes = [
  { text: 'Short standups', colour: cardColours[0] },
  { text: 'Faster builds', colour: cardColours[1] },
]

/**
 * Shows a choice of one template: its name, its column titles and two sample notes.
 * Wraps the radio input, so the label is the click target of the whole preview.
 * The preview content is hidden from assistive technology, so the accessible name stays the template name.
 */
function TemplatePreview(props: {
  option: Template
  selected: boolean
  onSelect: () => void
}) {
  const { option, selected, onSelect } = props
  const hasColumns = option.columns.length > 0
  return (
    <label className="template-option">
      <span className="template-name">
        <input
          type="radio"
          name="template"
          checked={selected}
          onChange={onSelect}
        />
        {option.title}
      </span>
      <span className="template-preview" aria-hidden="true">
        {hasColumns ? (
          <>
            <span className="template-columns">
              {option.columns.map((column) => (
                <span key={column.title} className="template-column">
                  {column.title}
                </span>
              ))}
            </span>
            {sampleNotes.map((note) => (
              <span
                key={note.text}
                className="sample-note"
                style={{ backgroundColor: note.colour }}
              >
                {note.text}
              </span>
            ))}
          </>
        ) : (
          <span className="template-no-columns">
            None, you add them on the board
          </span>
        )}
      </span>
    </label>
  )
}

export function StartPage() {
  const navigate = useNavigate()
  const [template, setTemplate] = useState<Template>(teamTemplate)
  const [title, setTitle] = useState(teamTemplate.title)
  const [anonymous, setAnonymous] = useState(teamTemplate.anonymousByDefault)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string>()

  function selectTemplate(templateId: string) {
    const selected = findTemplate(templateId)
    if (!selected) return
    setTemplate(selected)
    setTitle(selected.title)
    setAnonymous(selected.anonymousByDefault)
  }

  async function createTemplateBoard(event: FormEvent) {
    event.preventDefault()
    setCreating(true)
    setError(undefined)
    try {
      const { boardId, facilitatorToken } = await createBoard(
        template.id,
        title.trim(),
        anonymous,
      )
      saveFacilitatorToken(boardId, facilitatorToken)
      await navigate(`/boards/${boardId}`)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
      setCreating(false)
    }
  }

  return (
    <main className="start-page">
      <h1>Retrospective Board</h1>
      <p className="start-description">
        Run a team retrospective with columns, cards, a timer and action points.
      </p>
      <form onSubmit={(event) => void createTemplateBoard(event)}>
        <fieldset className="template-picker">
          <legend>Template</legend>
          {templates.map((option) => (
            <TemplatePreview
              key={option.id}
              option={option}
              selected={option.id === template.id}
              onSelect={() => selectTemplate(option.id)}
            />
          ))}
        </fieldset>
        <div className="start-fields">
          <label className="field-label">
            Board title
            <input
              maxLength={limits.boardTitle}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(event) => setAnonymous(event.target.checked)}
            />
            Anonymous mode (cards do not show their author)
          </label>
          <button
            type="submit"
            className="button-primary start-submit"
            disabled={creating || !title.trim()}
          >
            Create board
          </button>
          {error && (
            <p role="alert" className="start-error">
              {error}
            </p>
          )}
        </div>
      </form>
    </main>
  )
}
