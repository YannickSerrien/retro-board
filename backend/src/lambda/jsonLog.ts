/** Writes one structured JSON log line. Callers must pass only fields that are safe to store: no card text, names or secrets. */
export function logJson(
  level: 'info' | 'error',
  message: string,
  fields: Record<string, unknown> = {},
): void {
  console.log(JSON.stringify({ level, message, ...fields }))
}
