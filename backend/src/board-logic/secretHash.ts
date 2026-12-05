import { createHash } from 'node:crypto'

/** Returns the form of a participant secret or facilitator token that the board stores. The secret itself is never stored. */
export function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('base64url')
}
