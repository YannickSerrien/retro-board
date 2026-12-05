import type {
  Command,
  EventMessage,
  RejectionReason,
  ServerMessage,
  Snapshot,
} from '@retro-board/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { applyEvent } from './events/applyEvent.ts'
import {
  moveFacilitatorTokenFromUrlToStorage,
  readFacilitatorToken,
} from './facilitatorTokenStorage.ts'
import {
  readParticipantIdentity,
  saveParticipantIdentity,
} from './participantIdentityStorage.ts'
import { ReconnectingConnection } from './reconnectingConnection.ts'
import { hasVersionGap } from './versionGap.ts'

interface BoardView {
  snapshot: Snapshot | undefined
  rejection: RejectionReason | undefined
  /** The server clock minus the client clock when the last snapshot arrived. */
  serverClockOffsetMs: number
  /** False while the socket is closed or still opening. */
  connected: boolean
  /** True from the moment the client sees a version gap until the next snapshot arrives. */
  rejoinRequested: boolean
}

/**
 * Joins a board and keeps its snapshot current with the events the server sends.
 * After a disconnect it reconnects and joins again, and the new snapshot replaces the old one.
 */
export function useBoard(boardId: string) {
  const [view, setView] = useState<BoardView>(emptyView)
  const connection = useRef<ReconnectingConnection>(undefined)

  useEffect(() => {
    // the join below reads the token from storage, so the move must come first
    moveFacilitatorTokenFromUrlToStorage(boardId)
    const current = new ReconnectingConnection({
      onOpen: () => current.send(buildJoinCommand(boardId)),
      onConnectedChange: (connected) =>
        setView((view) => ({ ...view, connected })),
      onMessage: (message) => {
        rememberNewIdentity(boardId, message)
        const receivedAt = Date.now()
        setView((view) => applyServerMessage(view, message, receivedAt))
        if (isUnknownBoardRejection(message)) current.close()
      },
    })
    connection.current = current
    return () => current.close()
  }, [boardId])

  const { rejoinRequested } = view
  useEffect(() => {
    if (rejoinRequested) connection.current?.send(buildJoinCommand(boardId))
  }, [boardId, rejoinRequested])

  const sendCommand = useCallback((command: Command) => {
    setView((view) => ({ ...view, rejection: undefined }))
    connection.current?.send(command)
  }, [])

  const publishCards = useCallback(
    (columnId: string, texts: string[]) =>
      sendCommand({ type: 'publishCard', columnId, texts }),
    [sendCommand],
  )

  const renameSelf = useCallback(
    (displayName: string) => sendCommand({ type: 'renameSelf', displayName }),
    [sendCommand],
  )

  const setLocked = useCallback(
    (locked: boolean) =>
      sendCommand({ type: locked ? 'lockBoard' : 'unlockBoard' }),
    [sendCommand],
  )

  const { snapshot, rejection, connected, serverClockOffsetMs } = view
  return {
    snapshot,
    rejection,
    connected,
    serverClockOffsetMs,
    sendCommand,
    publishCards,
    renameSelf,
    setLocked,
  }
}

function buildJoinCommand(boardId: string): Command {
  return {
    type: 'join',
    boardId,
    identity: readParticipantIdentity(boardId),
    facilitatorToken: readFacilitatorToken(boardId),
  }
}

/** The board expired or never existed, so another join cannot succeed. */
function isUnknownBoardRejection(message: ServerMessage): boolean {
  return message.type === 'rejected' && message.reason === 'unknownBoard'
}

function rememberNewIdentity(boardId: string, message: ServerMessage): void {
  if (message.type === 'snapshot' && message.newIdentity) {
    saveParticipantIdentity(boardId, message.newIdentity)
  }
}

const emptyView: BoardView = {
  snapshot: undefined,
  rejection: undefined,
  serverClockOffsetMs: 0,
  connected: false,
  rejoinRequested: false,
}

function applyServerMessage(
  view: BoardView,
  message: ServerMessage,
  receivedAt: number,
): BoardView {
  switch (message.type) {
    case 'snapshot':
      return {
        ...view,
        snapshot: message.snapshot,
        rejection: undefined,
        rejoinRequested: false,
        serverClockOffsetMs: message.snapshot.serverTime - receivedAt,
      }
    case 'event':
      return applyEventMessage(view, message)
    case 'rejected':
      return { ...view, rejection: message.reason }
    case 'boardCreated':
      return view
  }
}

/** Applies an event, or asks for a new snapshot when the event skips a version. The new snapshot holds what the skipped events changed. */
function applyEventMessage(view: BoardView, message: EventMessage): BoardView {
  const { snapshot } = view
  if (!snapshot || view.rejoinRequested) return view
  if (hasVersionGap(snapshot.version, message.version)) {
    return { ...view, rejoinRequested: true }
  }
  return { ...view, snapshot: applyEvent(snapshot, message) }
}
