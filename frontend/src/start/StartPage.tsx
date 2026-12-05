import { teamTemplate } from '@retro-board/shared'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { saveFacilitatorToken } from '../board/facilitatorTokenStorage.ts'
import { createBoard } from './createBoard.ts'

export function StartPage() {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string>()

  async function createTeamBoard() {
    setCreating(true)
    setError(undefined)
    try {
      const { boardId, facilitatorToken } = await createBoard(teamTemplate.id)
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
      <p>
        Template: <strong>{teamTemplate.title}</strong> (
        {teamTemplate.columns.map((column) => column.title).join(', ')})
      </p>
      <button
        type="button"
        disabled={creating}
        onClick={() => void createTeamBoard()}
      >
        Create board
      </button>
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
