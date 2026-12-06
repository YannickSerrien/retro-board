import { useId, useState } from 'react'
import { AddColumnForm } from './AddColumnForm.tsx'
import { CopyableLink } from './CopyableLink.tsx'
import { CopyMarkdownButton } from './CopyMarkdownButton.tsx'
import {
  buildFacilitatorLink,
  buildParticipantLink,
} from './facilitatorLinks.ts'
import { readFacilitatorToken } from './facilitatorTokenStorage.ts'
import { RenameBoardForm } from './RenameBoardForm.tsx'

interface FacilitatorPanelProps {
  boardId: string
  title: string
  locked: boolean
  onSetLocked: (locked: boolean) => void
  onRenameBoard: (title: string) => void
  onAddColumn: (title: string, description: string) => void
  buildMarkdown: () => string
}

/** The controls only a facilitator sees: the two links to share, the board lock, the board title, new columns and the Markdown copy. */
export function FacilitatorPanel({
  boardId,
  title,
  locked,
  onSetLocked,
  onRenameBoard,
  onAddColumn,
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
      <RenameBoardForm
        key={title}
        currentTitle={title}
        locked={locked}
        onRename={onRenameBoard}
      />
      <AddColumnForm locked={locked} onAdd={onAddColumn} />
      <CopyMarkdownButton buildMarkdown={buildMarkdown} />
    </aside>
  )
}
