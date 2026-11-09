import { commandSchema, type Command } from './commands.ts'
import type { ServerMessage } from './serverMessages.ts'

export function encodeCommand(command: Command): string {
  return JSON.stringify(command)
}

/** Parses and validates a client message. Returns undefined when the message is not a known, well-formed command. */
export function decodeCommand(data: string): Command | undefined {
  const result = commandSchema.safeParse(parseJson(data))
  return result.success ? result.data : undefined
}

export function encodeServerMessage(message: ServerMessage): string {
  return JSON.stringify(message)
}

/** Parses a message from the server. The server is trusted, so the shape is not validated. */
export function decodeServerMessage(data: string): ServerMessage {
  return JSON.parse(data) as ServerMessage
}

function parseJson(data: string): unknown {
  try {
    return JSON.parse(data)
  } catch {
    return undefined
  }
}
