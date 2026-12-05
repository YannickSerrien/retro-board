import {
  encodeCommand,
  ServerMessageDecoder,
  type Command,
  type ServerMessage,
} from '@retro-board/shared'

export interface BoardConnectionHandlers {
  onMessage: (message: ServerMessage) => void
  onOpen?: () => void
  onClose?: () => void
}

/** One WebSocket to the /ws path on this page's origin. Commands sent before the socket opens are queued. */
export class BoardConnection {
  private readonly socket: WebSocket
  private readonly queued: string[] = []

  constructor({ onMessage, onOpen, onClose }: BoardConnectionHandlers) {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const decoder = new ServerMessageDecoder()
    this.socket = new WebSocket(`${protocol}//${location.host}/ws`)
    this.socket.addEventListener('open', () => {
      this.sendQueued()
      onOpen?.()
    })
    this.socket.addEventListener('message', (event) => {
      const message = decoder.decode(String(event.data))
      if (message) onMessage(message)
    })
    this.socket.addEventListener('close', () => onClose?.())
  }

  send(command: Command): void {
    const data = encodeCommand(command)
    if (this.socket.readyState === WebSocket.OPEN) this.socket.send(data)
    else this.queued.push(data)
  }

  close(): void {
    this.socket.close()
  }

  private sendQueued(): void {
    this.queued.splice(0).forEach((data) => this.socket.send(data))
  }
}
