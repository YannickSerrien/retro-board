import type {
  Command,
  RejectionReason,
  ServerMessage,
  Snapshot,
} from '@retro-board/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BoardConnection } from '../boardConnection.ts'
import { applyEvent } from './events/applyEvent.ts'
import {
  moveFacilitatorTokenFromUrlToStorage,
  readFacilitatorToken,
} from './facilitatorTokenStorage.ts'
import {
  readParticipantIdentity,
  saveParticipantIdentity,
} from './participantIdentityStorage.ts'

interface BoardView {
  snapshot: Snapshot | undefined
  rejection: RejectionReason | undefined
  /** The server clock minus the client clock when the last snapshot arrived. */
  serverClockOffsetMs: number
}

/** Joins a board and keeps its snapshot current with the events the server sends. */
export function useBoard(boardId: string) {
  const [view, setView] = useState<BoardView>(emptyView)
  const connection = useRef<BoardConnection>(undefined)

  useEffect(() => {
    // the join below reads the token from storage, so the move must come first
    moveFacilitatorTokenFromUrlToStorage(boardId)
    const current = new BoardConnection({
      onMessage: (message) => {
        rememberNewIdentity(boardId, message)
        const receivedAt = Date.now()
        setView((view) => applyServerMessage(view, message, receivedAt))
      },
    })
    current.send({
      type: 'join',
      boardId,
      identity: readParticipantIdentity(boardId),
      facilitatorToken: readFacilitatorToken(boardId),
    })
    connection.current = current
    return () => current.close()
  }, [boardId])

  const publishCard = useCallback((columnId: string, text: string) => {
    setView((view) => ({ ...view, rejection: undefined }))
    connection.current?.send({ type: 'publishCard', columnId, text })
  }, [])

  const renameSelf = useCallback((displayName: string) => {
    setView((view) => ({ ...view, rejection: undefined }))
    connection.current?.send({ type: 'renameSelf', displayName })
  }, [])

  const setLocked = useCallback((locked: boolean) => {
    setView((view) => ({ ...view, rejection: undefined }))
    connection.current?.send({ type: locked ? 'lockBoard' : 'unlockBoard' })
  }, [])

  const sendCommand = useCallback((command: Command) => {
    setView((view) => ({ ...view, rejection: undefined }))
    connection.current?.send(command)
  }, [])

  const setTimerDuration = useCallback(
    (durationMs: number) =>
      sendCommand({ type: 'setTimerDuration', durationMs }),
    [sendCommand],
  )

  const startTimer = useCallback(
    () => sendCommand({ type: 'startTimer' }),
    [sendCommand],
  )

  const resetTimer = useCallback(
    () => sendCommand({ type: 'resetTimer' }),
    [sendCommand],
  )

  return {
    ...view,
    publishCard,
    renameSelf,
    setLocked,
    setTimerDuration,
    startTimer,
    resetTimer,
  }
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
}

function applyServerMessage(
  view: BoardView,
  message: ServerMessage,
  receivedAt: number,
): BoardView {
  switch (message.type) {
    case 'snapshot':
      return {
        snapshot: message.snapshot,
        rejection: undefined,
        serverClockOffsetMs: message.snapshot.serverTime - receivedAt,
      }
    case 'event':
      return view.snapshot
        ? { ...view, snapshot: applyEvent(view.snapshot, message) }
        : view
    case 'rejected':
      return { ...view, rejection: message.reason }
    case 'boardCreated':
      return view
  }
}
