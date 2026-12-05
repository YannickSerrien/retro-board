/** A board expires this long after its last save. */
export const boardLifetimeMs = 30 * 24 * 60 * 60 * 1000

/** A connection record expires after this time, which is above API Gateway's 2 hour connection maximum. */
export const connectionLifetimeMs = 3 * 60 * 60 * 1000
