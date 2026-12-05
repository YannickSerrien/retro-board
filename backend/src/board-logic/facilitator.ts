import type { BoardState } from './boardState.ts'
import { hashSecret } from './secretHash.ts'

/**
 * Returns true when the participant is a facilitator of the board.
 * Every facilitator-only command must pass this check and reject with notFacilitator otherwise.
 */
export function isFacilitator(
  board: BoardState,
  participantId: string,
): boolean {
  return board.participants.some(
    (participant) =>
      participant.id === participantId && participant.isFacilitator,
  )
}

/** Returns true when the token is the one the board was created with. */
export function isFacilitatorToken(
  board: BoardState,
  token: string | undefined,
): boolean {
  return token !== undefined && hashSecret(token) === board.facilitatorTokenHash
}

/** Returns the board with the participant made a facilitator. Returns the same board object when the participant already is one. */
export function makeFacilitator(
  board: BoardState,
  participantId: string,
): BoardState {
  if (isFacilitator(board, participantId)) return board
  return {
    ...board,
    participants: board.participants.map((participant) =>
      participant.id === participantId
        ? { ...participant, isFacilitator: true }
        : participant,
    ),
  }
}
