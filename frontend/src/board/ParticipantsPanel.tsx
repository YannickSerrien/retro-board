import type { Participant } from '@retro-board/shared'
import { useId, useState, type FormEvent } from 'react'
import { limits } from '@retro-board/shared'

interface ParticipantsPanelProps {
  participants: Participant[]
  selfParticipantId: string
  onRename: (displayName: string) => void
}

/** Lists the participants on the board with their count, and lets the viewer change their own name. */
export function ParticipantsPanel({
  participants,
  selfParticipantId,
  onRename,
}: ParticipantsPanelProps) {
  const headingId = useId()
  const self = participants.find(({ id }) => id === selfParticipantId)

  return (
    <aside className="participants" aria-labelledby={headingId}>
      <h2 id={headingId}>Participants ({participants.length})</h2>
      <ul>
        {participants.map((participant) => (
          <li key={participant.id}>
            {participant.displayName}
            {participant.id === selfParticipantId && ' (you)'}
          </li>
        ))}
      </ul>
      {self && (
        <RenameForm
          key={self.displayName}
          currentName={self.displayName}
          onRename={onRename}
        />
      )}
    </aside>
  )
}

interface RenameFormProps {
  currentName: string
  onRename: (displayName: string) => void
}

/** Sends a trimmed name that differs from the current one. */
function RenameForm({ currentName, onRename }: RenameFormProps) {
  const [name, setName] = useState(currentName)

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed && trimmed !== currentName) onRename(trimmed)
  }

  return (
    <form className="rename-self" onSubmit={submit}>
      <input
        aria-label="Your name"
        maxLength={limits.displayName}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <button type="submit">Rename</button>
    </form>
  )
}
