import { isSameName } from '../displayNames.ts'
import { accept, reject, type BoardCommandHandler } from '../commandResult.ts'

/** Renames the participant to a name that no other participant on the board uses, as isSameName compares them. */
export const renameSelf: BoardCommandHandler<'renameSelf'> = (
  board,
  { displayName },
  { participantId },
) => {
  const self = board.participants.find(({ id }) => id === participantId)
  if (!self) return reject('notJoined')
  if (self.displayName === displayName) return accept(board, [])

  const isTaken = board.participants.some(
    (other) =>
      other.id !== participantId && isSameName(other.displayName, displayName),
  )
  if (isTaken) return reject('nameTaken')

  const participants = board.participants.map((participant) =>
    participant === self ? { ...participant, displayName } : participant,
  )
  return accept({ ...board, participants }, [
    { type: 'participantRenamed', participantId, displayName },
  ])
}
