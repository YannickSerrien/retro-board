import { useId, useState } from 'react'
import { CopyableLink } from './CopyableLink.tsx'
import { CopyMarkdownButton } from './CopyMarkdownButton.tsx'
import {
  buildFacilitatorLink,
  buildParticipantLink,
} from './facilitatorLinks.ts'
import { readFacilitatorToken } from './facilitatorTokenStorage.ts'

interface FacilitatorPanelProps {
  boardId: string
  locked: boolean
  onSetLocked: (locked: boolean) => void
  buildMarkdown: () => string
}

/** The controls only a facilitator sees: the two links to share, the board lock and the Markdown copy. */
export function FacilitatorPanel({
  boardId,
  locked,
  onSetLocked,
  buildMarkdown,
}: FacilitatorPanelProps) {
  const headingId = useId()
  const [facilitatorToken] = useState(() => readFacilitatorToken(boardId))

  return (
    <aside className="facilitator-panel" aria-labelledby={headingId}>
      <h2 id={headingId}>Facilitator</h2>
      <CopyableLink
        label="Participant link"
        hint="Share this to let people join."
        url={buildParticipantLink(location.origin, boardId)}
      />
      {facilitatorToken && (
        <CopyableLink
          label="Facilitator link"
          hint="Gives facilitator controls. Keep it private."
          restricted
          url={buildFacilitatorLink(location.origin, boardId, facilitatorToken)}
        />
      )}
      <button type="button" onClick={() => onSetLocked(!locked)}>
        {locked ? 'Unlock board' : 'Lock board'}
      </button>
      <CopyMarkdownButton buildMarkdown={buildMarkdown} />
    </aside>
  )
}
