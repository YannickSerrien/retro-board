import { useParams } from 'react-router'
import { rejectionMessages } from '../rejectionMessages.ts'
import { BoardNotFoundPage } from './BoardNotFoundPage.tsx'
import { ColumnView } from './ColumnView.tsx'
import { FacilitatorPanel } from './FacilitatorPanel.tsx'
import { ParticipantsPanel } from './ParticipantsPanel.tsx'
import { useBoard } from './useBoard.ts'

export function BoardPage() {
  const { boardId = '' } = useParams()
  const { snapshot, rejection, connected, publishCard, renameSelf, setLocked } =
    useBoard(boardId)
  const rejectionAlert = rejection && (
    <p role="alert">{rejectionMessages[rejection]}</p>
  )

  if (rejection === 'unknownBoard') return <BoardNotFoundPage />

  if (!snapshot) {
    return <main>{rejectionAlert ?? <p>Loading board…</p>}</main>
  }

  return (
    <main className="board-page">
      <h1>{snapshot.title}</h1>
      {!connected && (
        <p role="status" className="connection-indicator">
          Disconnected. Trying to reconnect…
        </p>
      )}
      {snapshot.locked && (
        <p role="status" className="lock-indicator">
          This board is locked. Nothing can be changed until the facilitator
          unlocks it.
        </p>
      )}
      {rejectionAlert}
      <div className="board-body">
        <div className="columns">
          {snapshot.columns.map((column) => (
            <ColumnView
              key={column.id}
              column={column}
              cards={snapshot.cards.filter(
                (card) => card.columnId === column.id,
              )}
              locked={snapshot.locked}
              onPublish={(text) => publishCard(column.id, text)}
            />
          ))}
        </div>
        <div className="side-panels">
          {snapshot.isFacilitator && (
            <FacilitatorPanel
              boardId={boardId}
              locked={snapshot.locked}
              onSetLocked={setLocked}
            />
          )}
          <ParticipantsPanel
            participants={snapshot.participants}
            selfParticipantId={snapshot.selfParticipantId}
            onRename={renameSelf}
          />
        </div>
      </div>
    </main>
  )
}
