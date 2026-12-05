/** Returns the local storage key of the board's facilitator token. */
function storageKey(boardId: string): string {
  return `retro-board:facilitator:${boardId}`
}

/** Returns the facilitator token this browser stored for the board, or undefined when there is none. */
export function readFacilitatorToken(boardId: string): string | undefined {
  try {
    return localStorage.getItem(storageKey(boardId)) ?? undefined
  } catch {
    return undefined
  }
}

/** Stores the token for the board so that a reload joins as a facilitator. Blocked or full storage is ignored: the facilitator rights then end with the page. */
export function saveFacilitatorToken(boardId: string, token: string): void {
  try {
    localStorage.setItem(storageKey(boardId), token)
  } catch {
    // storage is blocked or full
  }
}

/**
 * Moves the token from the address fragment of the page to local storage for the board, and removes the fragment from the address.
 * A page without a fragment is left as it is.
 */
export function moveFacilitatorTokenFromUrlToStorage(boardId: string): void {
  const token = location.hash.slice(1)
  if (!token) return

  saveFacilitatorToken(boardId, token)
  history.replaceState(history.state, '', location.pathname + location.search)
}
