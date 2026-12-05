import type {
  ActionPointFields,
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
        setView((view) => applyServerMessage(view, message))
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

  const addActionPoint = useCallback((fields: ActionPointFields) => {
    setView((view) => ({ ...view, rejection: undefined }))
    connection.current?.send({ type: 'addActionPoint', ...fields })
  }, [])

  const editActionPoint = useCallback(
    (actionPointId: string, fields: ActionPointFields) => {
      setView((view) => ({ ...view, rejection: undefined }))
      connection.current?.send({
        type: 'editActionPoint',
        actionPointId,
        ...fields,
      })
    },
    [],
  )

  const deleteActionPoint = useCallback((actionPointId: string) => {
    setView((view) => ({ ...view, rejection: undefined }))
    connection.current?.send({ type: 'deleteActionPoint', actionPointId })
  }, [])

  return {
    ...view,
    publishCard,
    renameSelf,
    setLocked,
    addActionPoint,
    editActionPoint,
    deleteActionPoint,
  }
}

function rememberNewIdentity(boardId: string, message: ServerMessage): void {
  if (message.type === 'snapshot' && message.newIdentity) {
    saveParticipantIdentity(boardId, message.newIdentity)
  }
}

const emptyView: BoardView = { snapshot: undefined, rejection: undefined }

function applyServerMessage(
  view: BoardView,
  message: ServerMessage,
): BoardView {
  switch (message.type) {
    case 'snapshot':
      return { snapshot: message.snapshot, rejection: undefined }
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
