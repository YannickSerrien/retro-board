import { useId, useState } from 'react'
import { CopyableLink } from './CopyableLink.tsx'
import {
  buildFacilitatorLink,
  buildParticipantLink,
} from './facilitatorLinks.ts'
import { readFacilitatorToken } from './facilitatorTokenStorage.ts'

interface FacilitatorPanelProps {
  boardId: string
  locked: boolean
  onSetLocked: (locked: boolean) => void
}

/** The controls only a facilitator sees: the two links to share, and the board lock. */
export function FacilitatorPanel({
  boardId,
  locked,
  onSetLocked,
}: FacilitatorPanelProps) {
  const headingId = useId()
  const [facilitatorToken] = useState(() => readFacilitatorToken(boardId))

  return (
    <aside className="facilitator-panel" aria-labelledby={headingId}>
      <h2 id={headingId}>Facilitator</h2>
      <CopyableLink
        label="Participant link"
        url={buildParticipantLink(location.origin, boardId)}
      />
      {facilitatorToken && (
        <CopyableLink
          label="Facilitator link"
          url={buildFacilitatorLink(location.origin, boardId, facilitatorToken)}
        />
      )}
      <button type="button" onClick={() => onSetLocked(!locked)}>
        {locked ? 'Unlock board' : 'Lock board'}
      </button>
    </aside>
  )
}
