import { Link } from 'react-router'

/** Shown when the board link is unknown or the board has expired. */
export function BoardNotFoundPage() {
  return (
    <main>
      <h1>Board not found</h1>
      <p>This board does not exist, or it expired.</p>
      <Link to="/">Create a new board</Link>
    </main>
  )
}
