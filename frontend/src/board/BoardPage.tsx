import { useParams } from 'react-router'
import { rejectionMessages } from '../rejectionMessages.ts'
import { ColumnView } from './ColumnView.tsx'
import { ParticipantsPanel } from './ParticipantsPanel.tsx'
import { useBoard } from './useBoard.ts'

export function BoardPage() {
  const { boardId = '' } = useParams()
  const { snapshot, rejection, publishCard, renameSelf } = useBoard(boardId)
  const rejectionAlert = rejection && (
    <p role="alert">{rejectionMessages[rejection]}</p>
  )

  if (!snapshot) {
    return <main>{rejectionAlert ?? <p>Loading board…</p>}</main>
  }

  return (
    <main className="board-page">
      <h1>{snapshot.title}</h1>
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
              onPublish={(text) => publishCard(column.id, text)}
            />
          ))}
        </div>
        <ParticipantsPanel
          participants={snapshot.participants}
          selfParticipantId={snapshot.selfParticipantId}
          onRename={renameSelf}
        />
      </div>
    </main>
  )
}
