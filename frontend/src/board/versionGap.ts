/**
 * Returns true when an event skips a board version that the client never saw.
 * A change moves the board one version up. An event may also carry the client's own version, because a presence event does not change the board.
 */
export function hasVersionGap(
  clientVersion: number,
  eventVersion: number,
): boolean {
  return eventVersion > clientVersion + 1
}
