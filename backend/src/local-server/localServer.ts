import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { WebSocket, WebSocketServer, type RawData } from 'ws'
import type { BoardStore } from '../board-store/boardStore.ts'
import { MessageHandler } from '../message-handler/messageHandler.ts'
import type { Transport } from '../message-handler/transport.ts'

export interface LocalServerOptions {
  /** Pass 0 to let the operating system pick a free port. */
  port: number
  store: BoardStore
}

export interface LocalServer {
  /** The WebSocket URL clients connect to. */
  url: string
  close(): Promise<void>
}

/** Starts a WebSocket server on the /ws path that serves the board protocol. */
export async function startLocalServer({
  port,
  store,
}: LocalServerOptions): Promise<LocalServer> {
  const sockets = new Map<string, WebSocket>()
  const handler = new MessageHandler(store, socketTransport(sockets))
  const httpServer = createServer()
  const webSocketServer = new WebSocketServer({
    server: httpServer,
    path: '/ws',
  })

  webSocketServer.on('connection', (socket) => {
    const connectionId = randomUUID()
    sockets.set(connectionId, socket)

    socket.on('message', (data) => {
      handler
        .handleMessage(connectionId, rawDataToText(data))
        .catch(logFailure('message'))
    })
    socket.on('close', () => {
      sockets.delete(connectionId)
      handler.handleDisconnect(connectionId).catch(logFailure('disconnect'))
    })
  })

  await new Promise<void>((resolve) => httpServer.listen(port, resolve))
  const { port: boundPort } = httpServer.address() as AddressInfo

  return {
    url: `ws://localhost:${boundPort}/ws`,
    close: () => closeServer(httpServer, webSocketServer),
  }
}

function socketTransport(sockets: Map<string, WebSocket>): Transport {
  return {
    send(connectionId, data) {
      const socket = sockets.get(connectionId)
      if (socket?.readyState === WebSocket.OPEN) socket.send(data)
      return Promise.resolve()
    },
  }
}

function rawDataToText(data: RawData): string {
  if (Array.isArray(data)) return Buffer.concat(data).toString()
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString()
  return data.toString()
}

function logFailure(route: string): (error: unknown) => void {
  return (error) => console.error(`${route} handling failed`, error)
}

function closeServer(
  httpServer: ReturnType<typeof createServer>,
  webSocketServer: WebSocketServer,
): Promise<void> {
  webSocketServer.clients.forEach((socket) => socket.terminate())
  return new Promise((resolve, reject) => {
    webSocketServer.close()
    httpServer.close((error) => (error ? reject(error) : resolve()))
  })
}
