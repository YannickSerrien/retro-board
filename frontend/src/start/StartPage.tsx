import {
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
      <h1>Retro Board</h1>
      <form onSubmit={(event) => void createTemplateBoard(event)}>
        <fieldset>
          <legend>Template</legend>
          {templates.map((option) => (
            <label key={option.id} className="template-option">
              <input
                type="radio"
                name="template"
                checked={option.id === template.id}
                onChange={() => selectTemplate(option.id)}
              />
              {option.title}
            </label>
          ))}
        </fieldset>
        <p>
          Columns:{' '}
          {template.columns.length > 0
            ? template.columns.map((column) => column.title).join(', ')
            : 'none, you add them on the board'}
        </p>
        <label>
          Board title
          <input
            maxLength={limits.boardTitle}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(event) => setAnonymous(event.target.checked)}
          />
          Anonymous mode (cards do not show their author)
        </label>
        <button type="submit" disabled={creating || !title.trim()}>
          Create board
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
