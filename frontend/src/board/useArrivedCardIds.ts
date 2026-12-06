import type { Snapshot } from '@retro-board/shared'
import { useState } from 'react'
import { noArrivals, trackArrivals } from './arrivedCards.ts'

/**
 * Returns the IDs of the cards that arrived through an event after the latest snapshot.
 * The cards of a snapshot, including the one after a reconnect, are not in the set.
 * The state is local to the caller and never reaches the server.
 */
export function useArrivedCardIds(
  snapshot: Snapshot | undefined,
): ReadonlySet<string> {
  const [state, setState] = useState(noArrivals)
  // The server time stays the same through events, so it only changes with a new snapshot.
  const next = snapshot
    ? trackArrivals(
        state,
        snapshot.serverTime,
        snapshot.cards.map(({ id }) => id),
      )
    : state
  // Updating during render makes React render again before it paints, so the first cards never see an empty set.
  if (next !== state) setState(next)
  return next.arrivedIds
}
