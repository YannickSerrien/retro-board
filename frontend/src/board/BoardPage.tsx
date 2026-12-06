import { buildMarkdownExport, limits, type Column } from '@retro-board/shared'
import { useParams } from 'react-router'
import { rejectionMessages } from '../rejectionMessages.ts'
import { AddColumnForm } from './AddColumnForm.tsx'
import { BoardNotFoundPage } from './BoardNotFoundPage.tsx'
import { moveColumnId } from './columnOrder.ts'
import { ColumnControls } from './ColumnControls.tsx'
import { ColumnView } from './ColumnView.tsx'
import { EditableText } from './EditableText.tsx'
import { ActionPointsPanel } from './ActionPointsPanel.tsx'
import { FacilitatorPanel } from './FacilitatorPanel.tsx'
import { ParticipantsPanel } from './ParticipantsPanel.tsx'
import { TimerPanel } from './TimerPanel.tsx'
import { useArrivedCardIds } from './useArrivedCardIds.ts'
import { useBoard } from './useBoard.ts'

export function BoardPage() {
  const { boardId = '' } = useParams()
  const {
    snapshot,
    rejection,
    connected,
    serverClockOffsetMs,
    sendCommand,
    publishCards,
    renameSelf,
    setLocked,
  } = useBoard(boardId)
  const arrivedCardIds = useArrivedCardIds(snapshot)
  const rejectionAlert = rejection && (
    <p role="alert" className="banner">
      {rejectionMessages[rejection]}
    </p>
  )

  if (rejection === 'unknownBoard') return <BoardNotFoundPage />

  if (!snapshot) {
    return <main>{rejectionAlert ?? <p>Loading board…</p>}</main>
  }

  return (
    <main className="board-page">
      <header className="board-header">
        <EditableText
          as="h1"
          value={snapshot.title}
          editLabel="Board title"
          placeholder="Board title"
          maxLength={limits.boardTitle}
          required
          editable={snapshot.isFacilitator && !snapshot.locked}
          onSave={(title) => sendCommand({ type: 'renameBoard', title })}
        />
        <ConnectionState connected={connected} />
      </header>
      {snapshot.locked && (
        <p role="status" className="banner">
          This board is locked. Nothing can be changed until the facilitator
          unlocks it.
        </p>
      )}
      {rejectionAlert}
      <div className="board-body">
        <div className="columns">
          {snapshot.columns.map((column, index) => (
            <ColumnView
              key={column.id}
              boardId={boardId}
              column={column}
              cards={snapshot.cards.filter(
                (card) => card.columnId === column.id,
              )}
              arrivedCardIds={arrivedCardIds}
              locked={snapshot.locked}
              isFacilitator={snapshot.isFacilitator}
              cardActions={{
                onEdit: (cardId, text) =>
                  sendCommand({ type: 'editCard', cardId, text }),
                onRecolour: (cardId, colour) =>
                  sendCommand({ type: 'recolourCard', cardId, colour }),
                onDelete: (cardId) =>
                  sendCommand({ type: 'deleteCard', cardId }),
              }}
              onPublish={(texts) => publishCards(column.id, texts)}
              onEditTitle={(title) =>
                sendCommand(buildEditColumnCommand(column, { title }))
              }
              onEditDescription={(description) =>
                sendCommand(buildEditColumnCommand(column, { description }))
              }
              facilitatorControls={
                snapshot.isFacilitator && (
                  <ColumnControls
                    column={column}
                    isFirst={index === 0}
                    isLast={index === snapshot.columns.length - 1}
                    locked={snapshot.locked}
                    onMove={(offset) =>
                      sendCommand({
                        type: 'reorderColumns',
                        columnIds: moveColumnId(
                          snapshot.columns.map(({ id }) => id),
                          column.id,
                          offset,
                        ),
                      })
                    }
                    onDelete={() =>
                      sendCommand({ type: 'deleteColumn', columnId: column.id })
                    }
                  />
                )
              }
            />
          ))}
          {snapshot.isFacilitator && (
            <AddColumnForm
              locked={snapshot.locked}
              onAdd={(title) =>
                sendCommand({ type: 'addColumn', title, description: '' })
              }
            />
          )}
        </div>
        <div className="side-panels">
          {snapshot.isFacilitator && (
            <FacilitatorPanel
              boardId={boardId}
              locked={snapshot.locked}
              onSetLocked={setLocked}
              buildMarkdown={() => buildMarkdownExport(snapshot, new Date())}
            />
          )}
          <TimerPanel
            timer={snapshot.timer}
            serverClockOffsetMs={serverClockOffsetMs}
            isFacilitator={snapshot.isFacilitator}
            onSetDuration={(durationMs) =>
              sendCommand({ type: 'setTimerDuration', durationMs })
            }
            onStart={() => sendCommand({ type: 'startTimer' })}
            onReset={() => sendCommand({ type: 'resetTimer' })}
          />
          <ActionPointsPanel
            actionPoints={snapshot.actionPoints}
            presentNames={snapshot.participants.map(
              ({ displayName }) => displayName,
            )}
            locked={snapshot.locked}
            onAdd={(fields) =>
              sendCommand({ type: 'addActionPoint', ...fields })
            }
            onEdit={(actionPointId, fields) =>
              sendCommand({ type: 'editActionPoint', actionPointId, ...fields })
            }
            onDelete={(actionPointId) =>
              sendCommand({ type: 'deleteActionPoint', actionPointId })
            }
          />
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

/** Builds the command that replaces the given fields of a column and keeps the others. */
function buildEditColumnCommand(
  column: Column,
  changes: Partial<Pick<Column, 'title' | 'description'>>,
) {
  return {
    type: 'editColumn' as const,
    columnId: column.id,
    title: column.title,
    description: column.description,
    ...changes,
  }
}

/** Shows a dot and the connection state. Only the disconnected text is a live status. */
function ConnectionState({ connected }: { connected: boolean }) {
  if (connected) return <p className="connection connection-on">Connected</p>
  return (
    <p role="status" className="connection connection-off">
      Disconnected. Trying to reconnect…
    </p>
  )
}
