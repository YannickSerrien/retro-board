import type {
  RejectionReason,
  ServerMessage,
  Snapshot,
} from '@retro-board/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BoardConnection } from '../boardConnection.ts'
import { applyEvent } from './events/applyEvent.ts'

interface BoardView {
  snapshot: Snapshot | undefined
  rejection: RejectionReason | undefined
}

/** Joins a board and keeps its snapshot current with the events the server sends. */
export function useBoard(boardId: string) {
  const [view, setView] = useState<BoardView>(emptyView)
  const connection = useRef<BoardConnection>(undefined)

  useEffect(() => {
    const current = new BoardConnection({
      onMessage: (message) =>
        setView((view) => applyServerMessage(view, message)),
    })
    current.send({ type: 'join', boardId })
    connection.current = current
    return () => current.close()
  }, [boardId])

  const publishCard = useCallback((columnId: string, text: string) => {
    setView((view) => ({ ...view, rejection: undefined }))
    connection.current?.send({ type: 'publishCard', columnId, text })
  }, [])

  return { ...view, publishCard }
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
