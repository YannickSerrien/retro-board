/** Returns the link that opens the board as a participant. */
export function buildParticipantLink(origin: string, boardId: string): string {
  return `${origin}/boards/${boardId}`
}

/** Returns the link that opens the board as a facilitator. The token sits in the fragment, so no HTTP request carries it. */
export function buildFacilitatorLink(
  origin: string,
  boardId: string,
  token: string,
): string {
  return `${buildParticipantLink(origin, boardId)}#${token}`
}
