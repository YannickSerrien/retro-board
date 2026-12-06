/** The cards a board has shown, and which of them arrived after the latest snapshot. */
export interface ArrivalState {
  /** Identifies the snapshot that the IDs below belong to. Events do not change it. */
  snapshotKey: number | undefined
  /** Every card ID in the snapshot or in an event since. */
  seenIds: ReadonlySet<string>
  /** Card IDs that appeared through an event after the snapshot. */
  arrivedIds: ReadonlySet<string>
}

/** The state before any snapshot has arrived. */
export const noArrivals: ArrivalState = {
  snapshotKey: undefined,
  seenIds: new Set(),
  arrivedIds: new Set(),
}

/**
 * Returns the state for the cards that are on the board now.
 * A new snapshot key starts over: all its cards count as seen and none as arrived.
 * With the same key, each card that was not seen before counts as arrived.
 * Returns the same object when nothing changed.
 */
export function trackArrivals(
  state: ArrivalState,
  snapshotKey: number,
  cardIds: string[],
): ArrivalState {
  if (snapshotKey !== state.snapshotKey) {
    return { snapshotKey, seenIds: new Set(cardIds), arrivedIds: new Set() }
  }
  const newIds = cardIds.filter((id) => !state.seenIds.has(id))
  if (newIds.length === 0) return state
  return {
    snapshotKey,
    seenIds: new Set([...state.seenIds, ...newIds]),
    arrivedIds: new Set([...state.arrivedIds, ...newIds]),
  }
}
