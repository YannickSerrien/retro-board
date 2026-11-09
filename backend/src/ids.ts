import { randomBytes } from 'node:crypto'

/** Returns 128 random bits, encoded URL-safe. */
export function newId(): string {
  return randomBytes(16).toString('base64url')
}
