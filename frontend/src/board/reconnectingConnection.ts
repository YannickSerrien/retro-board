import type { Command, ServerMessage } from '@retro-board/shared'
import { BoardConnection } from '../boardConnection.ts'

const firstRetryDelayMs = 1000
const maxRetryDelayMs = 30_000
// API Gateway closes a connection that is idle for 10 minutes.
const pingIntervalMs = 5 * 60 * 1000

/** Returns the wait before the next reconnect attempt: 1 second, doubling up to 30 seconds. */
export function getReconnectDelayMs(failedAttempts: number): number {
  return Math.min(firstRetryDelayMs * 2 ** failedAttempts, maxRetryDelayMs)
}

export interface ReconnectingConnectionHandlers {
  onMessage: (message: ServerMessage) => void
  /** Runs each time a socket opens, the first time and after every reconnect. The server knows nothing of the client until it joins here. */
  onOpen: () => void
  onConnectedChange: (connected: boolean) => void
}

/**
 * A connection to the board server that opens a new socket whenever the current one closes.
 * It pings while connected, so that an idle connection stays open.
 */
export class ReconnectingConnection {
  private readonly handlers: ReconnectingConnectionHandlers
  private connection: BoardConnection | undefined
  private connected = false
  private stopped = false
  private failedAttempts = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined
  private pingTimer: ReturnType<typeof setInterval> | undefined

  constructor(handlers: ReconnectingConnectionHandlers) {
    this.handlers = handlers
    this.open()
  }

  /** Sends the command while connected. While offline the command is dropped, because the join after a reconnect replaces the client's state. */
  send(command: Command): void {
    if (this.connected) this.connection?.send(command)
  }

  /** Closes the socket and stops reconnecting. */
  close(): void {
    this.stopped = true
    clearTimeout(this.reconnectTimer)
    this.stopPinging()
    this.connection?.close()
  }

  private open(): void {
    this.connection = new BoardConnection({
      onMessage: (message) => {
        if (!this.stopped) this.handlers.onMessage(message)
      },
      onOpen: () => this.handleOpen(),
      onClose: () => this.handleClose(),
    })
  }

  private handleOpen(): void {
    if (this.stopped) return
    this.failedAttempts = 0
    this.setConnected(true)
    this.pingTimer = setInterval(
      () => this.send({ type: 'ping' }),
      pingIntervalMs,
    )
    this.handlers.onOpen()
  }

  private handleClose(): void {
    if (this.stopped) return
    this.stopPinging()
    this.setConnected(false)
    this.reconnectTimer = setTimeout(
      () => this.open(),
      getReconnectDelayMs(this.failedAttempts++),
    )
  }

  private setConnected(connected: boolean): void {
    if (this.connected === connected) return
    this.connected = connected
    this.handlers.onConnectedChange(connected)
  }

  private stopPinging(): void {
    clearInterval(this.pingTimer)
  }
}
