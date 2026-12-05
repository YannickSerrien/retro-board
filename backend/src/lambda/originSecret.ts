import { timingSafeEqual } from 'node:crypto'

/** The header that CloudFront adds to every request to API Gateway. */
export const originSecretHeader = 'x-retro-board-origin-secret'

/** Returns true when the headers hold the expected secret. Header names are matched without regard to case. */
export function hasOriginSecret(
  headers: Record<string, string | undefined> | null | undefined,
  expectedSecret: string,
): boolean {
  const entry = Object.entries(headers ?? {}).find(
    ([name]) => name.toLowerCase() === originSecretHeader,
  )
  const received = Buffer.from(entry?.[1] ?? '')
  const expected = Buffer.from(expectedSecret)
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  )
}
