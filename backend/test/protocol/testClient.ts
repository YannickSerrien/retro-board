import {
  decodeServerMessage,
  encodeCommand,
  type Command,
  type ServerMessage,
} from '@retro-board/shared'

const messageTimeoutMs = 2000

/** A protocol client for tests. It records every server message so tests can read them in arrival order. */
export class TestClient {
  private readonly socket: WebSocket
  private readonly received: ServerMessage[] = []
  private readCount = 0
  private notifyArrival: (() => void) | undefined

  private constructor(socket: WebSocket) {
    this.socket = socket
    socket.addEventListener('message', (event) => {
      this.received.push(decodeServerMessage(String(event.data)))
      this.notifyArrival?.()
    })
  }

  static async connect(url: string): Promise<TestClient> {
    const socket = new WebSocket(url)
    await new Promise<void>((resolve, reject) => {
      socket.addEventListener('open', () => resolve())
      socket.addEventListener('error', () =>
        reject(new Error(`could not connect to ${url}`)),
      )
    })
    return new TestClient(socket)
  }

  send(command: Command): void {
    this.socket.send(encodeCommand(command))
  }

  sendRaw(data: string): void {
    this.socket.send(data)
  }

  /** Resolves with the oldest message this client has not read yet. */
  async nextMessage(): Promise<ServerMessage> {
    if (this.readCount === this.received.length) {
      await this.waitForArrival()
    }
    const message = this.received[this.readCount]
    this.readCount++
    if (!message) throw new Error('a message arrived but was not recorded')
    return message
  }

  /** Resolves with the oldest unread message, and fails when it has another type. */
  async nextMessageOfType<T extends ServerMessage['type']>(
    type: T,
  ): Promise<Extract<ServerMessage, { type: T }>> {
    const message = await this.nextMessage()
    if (message.type !== type) {
      throw new Error(
        `expected a ${type} message, received ${JSON.stringify(message)}`,
      )
    }
    return message as Extract<ServerMessage, { type: T }>
  }

  /** Every message received so far, including the ones already read. */
  allMessages(): ServerMessage[] {
    return [...this.received]
  }

  close(): void {
    this.socket.close()
  }

  private waitForArrival(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`no message within ${messageTimeoutMs} ms`)),
        messageTimeoutMs,
      )
      this.notifyArrival = () => {
        clearTimeout(timer)
        this.notifyArrival = undefined
        resolve()
      }
    })
  }
}
