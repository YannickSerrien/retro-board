import {
  limits,
  type CommandOfType,
  type ParticipantIdentity,
} from '@retro-board/shared'
import type { BoardState, StoredParticipant } from '../boardState.ts'
import { pickFunnyName } from '../displayNames.ts'
import { isFacilitatorToken, makeFacilitator } from '../facilitator.ts'
import { hashSecret } from '../secretHash.ts'
import {
  acceptJoin,
  reject,
  type CommandContext,
  type CommandResult,
} from '../commandResult.ts'

/**
 * Joins the participant named by the identity when the secret matches the stored hash.
 * Any other join adds a new participant with a funny name and a new identity.
 * A join with the facilitator token makes the joined participant a facilitator.
 */
export function join(
  board: BoardState,
  { identity, facilitatorToken }: CommandOfType<'join'>,
  context: CommandContext,
): CommandResult {
  const result = admitParticipant(board, identity, context)
  if (!result.accepted || !result.joined) return result
  if (!isFacilitatorToken(board, facilitatorToken)) return result

  return {
    ...result,
    board: makeFacilitator(result.board, result.joined.participantId),
  }
}

/** Resolves the join to the returning participant, or to a new one. */
function admitParticipant(
  board: BoardState,
  identity: ParticipantIdentity | undefined,
  context: CommandContext,
): CommandResult {
  const returning = findReturningParticipant(board, identity)
  return returning
    ? acceptJoin(board, { participantId: returning.id })
    : admitNewParticipant(board, context)
}

/** Returns the stored participant when the identity carries the matching secret. */
function findReturningParticipant(
  board: BoardState,
  identity: ParticipantIdentity | undefined,
): StoredParticipant | undefined {
  if (!identity) return undefined
  const stored = board.participants.find(
    (participant) => participant.id === identity.participantId,
  )
  return stored?.secretHash === hashSecret(identity.participantSecret)
    ? stored
    : undefined
}

/**
 * Adds a participant with a unique funny name, and a new ID and secret that only the joining client receives.
 * Rejects the join when the board already holds the maximum number of participants.
 */
function admitNewParticipant(
  board: BoardState,
  { newId, random }: CommandContext,
): CommandResult {
  if (board.participants.length >= limits.participantsPerBoard) {
    return reject('limitReached')
  }

  const newIdentity = { participantId: newId(), participantSecret: newId() }
  const participant: StoredParticipant = {
    id: newIdentity.participantId,
    displayName: pickFunnyName(
      board.participants.map((existing) => existing.displayName),
      random,
    ),
    secretHash: hashSecret(newIdentity.participantSecret),
    isFacilitator: false,
  }
  return acceptJoin(
    { ...board, participants: [...board.participants, participant] },
    { participantId: participant.id, newIdentity },
  )
}
