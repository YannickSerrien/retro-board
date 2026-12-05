import {
  ChunkReassembler,
  maxFrameBytes,
  toChunkFrames,
  utf8ByteLength,
  type ChunkFrame,
} from './chunks.ts'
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

/**
 * Encodes a server message as the frames to send, in order.
 * A message over maxFrameBytes becomes numbered chunks. The message ID ties the chunks of one message together, so it must differ between messages.
 */
export function encodeServerMessage(
  message: ServerMessage,
  messageId: string,
): string[] {
  const text = JSON.stringify(message)
  return utf8ByteLength(text) <= maxFrameBytes
    ? [text]
    : toChunkFrames(text, messageId)
}

/** Turns the frames of one connection back into server messages. Use one decoder per connection. */
export class ServerMessageDecoder {
  private readonly chunks = new ChunkReassembler()

  /**
   * Parses one frame. Returns undefined while a chunked message is incomplete.
   * The server is trusted, so the shape is not validated.
   */
  decode(frame: string): ServerMessage | undefined {
    const parsed = JSON.parse(frame) as ServerMessage | ChunkFrame
    if (parsed.type !== 'chunk') return parsed

    const text = this.chunks.add(parsed)
    return text === undefined ? undefined : (JSON.parse(text) as ServerMessage)
  }
}

function parseJson(data: string): unknown {
  try {
    return JSON.parse(data)
  } catch {
    return undefined
  }
}
