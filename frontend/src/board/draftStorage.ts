/** The local storage key that holds the drafts of one column on one board. */
function storageKey(boardId: string, columnId: string): string {
  return `retro-board:drafts:${boardId}:${columnId}`
}

/** Returns the drafts this browser stored for the column, or an empty list when there are none or they are damaged. */
export function readDrafts(boardId: string, columnId: string): string[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(storageKey(boardId, columnId)) ?? '[]',
    )
    return Array.isArray(parsed) &&
      parsed.every((draft) => typeof draft === 'string')
      ? parsed
      : []
  } catch {
    return []
  }
}

/** Stores the drafts of the column so that a reload shows them again. Blocked or full storage is ignored: the drafts then last until the page closes. */
export function saveDrafts(
  boardId: string,
  columnId: string,
  drafts: string[],
): void {
  try {
    localStorage.setItem(storageKey(boardId, columnId), JSON.stringify(drafts))
  } catch {
    // storage is blocked or full
  }
}
