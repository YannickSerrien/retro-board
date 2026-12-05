import {
  participantIdentitySchema,
  type ParticipantIdentity,
} from '@retro-board/shared'

function storageKey(boardId: string): string {
  return `retro-board:participant:${boardId}`
}

/** Returns the identity this browser stored for the board, or undefined when there is none or it is damaged. */
export function readParticipantIdentity(
  boardId: string,
): ParticipantIdentity | undefined {
  try {
    const stored = localStorage.getItem(storageKey(boardId))
    if (!stored) return undefined
    const parsed = participantIdentitySchema.safeParse(JSON.parse(stored))
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}

/** Stores the identity for the board so that a reload joins as the same participant. Blocked or full storage is ignored: the participant then gets a new name after a reload. */
export function saveParticipantIdentity(
  boardId: string,
  identity: ParticipantIdentity,
): void {
  try {
    localStorage.setItem(storageKey(boardId), JSON.stringify(identity))
  } catch {
    // storage is blocked or full
  }
}
