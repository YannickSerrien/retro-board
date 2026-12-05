/** API Gateway delivers at most 32 KB in one WebSocket frame. */
export const maxFrameBytes = 32 * 1024

/** One numbered piece of a server message that does not fit in a frame. */
export interface ChunkFrame {
  type: 'chunk'
  messageId: string
  /** Counts from 0. */
  index: number
  count: number
  data: string
}

// A character takes at most 3 bytes in UTF-8, and a frame holds the chunk text inside a JSON string.
// The allowance covers the other frame fields and a surrogate pair that a cut splits into two escapes.
const worstBytesPerCharacter = 3
const frameFieldsAllowanceBytes = 512
const charactersPerChunk = Math.floor(
  (maxFrameBytes - frameFieldsAllowanceBytes) / worstBytesPerCharacter,
)

/** Returns the size of the text in UTF-8 bytes. */
export function utf8ByteLength(text: string): number {
  let bytes = 0
  for (const character of text) {
    bytes += utf8BytesOf(character.codePointAt(0) ?? 0)
  }
  return bytes
}

function utf8BytesOf(codePoint: number): number {
  if (codePoint < 0x80) return 1
  if (codePoint < 0x800) return 2
  return codePoint < 0x10000 ? 3 : 4
}

/** Splits the text into chunk frames that each fit in maxFrameBytes. */
export function toChunkFrames(text: string, messageId: string): string[] {
  const count = Math.ceil(text.length / charactersPerChunk)
  return Array.from({ length: count }, (_, index) => {
    const start = index * charactersPerChunk
    const frame: ChunkFrame = {
      type: 'chunk',
      messageId,
      index,
      count,
      data: text.slice(start, start + charactersPerChunk),
    }
    return JSON.stringify(frame)
  })
}

/** Collects chunk frames until a message is complete. Chunks of different messages may interleave and arrive in any order. */
export class ChunkReassembler {
  private readonly pending = new Map<string, Map<number, string>>()

  /** Returns the whole text once its last chunk arrives, and undefined before that. */
  add({ messageId, index, count, data }: ChunkFrame): string | undefined {
    const parts = this.pending.get(messageId) ?? new Map<number, string>()
    parts.set(index, data)
    if (parts.size < count) {
      this.pending.set(messageId, parts)
      return undefined
    }

    this.pending.delete(messageId)
    return Array.from({ length: count }, (_, position) =>
      parts.get(position),
    ).join('')
  }
}
